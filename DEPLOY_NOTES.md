# Redleans — Deploy & Operations Notes

This project is built and verified **locally only**. Nothing has been pushed, deployed or hosted. The commands below are for you to run when you decide to put Redleans online.

## 1. What gets deployed

| Piece | Folder | Runtime | Secret / config |
| --- | --- | --- | --- |
| `redleans-api` | `worker/` | Cloudflare Worker (Wrangler v4, `nodejs_compat`) | `GEMINI_API_KEY` secret; optional `ALLOWED_ORIGIN` |
| `redleans-web` | `web/` | Static files from `npm run build` (`web/dist`) | `VITE_API_URL` at build time (optional) |

There is no database, KV namespace, R2 bucket, Durable Object, queue or cron trigger. The Worker is a stateless request/response handler built around the official `@google/genai` SDK.

### Cost model

- **Cloudflare Worker**: free plan is sufficient. This code does not create any billable resources.
- **Static frontend**: any free static host works (Cloudflare Pages direct upload, Netlify Drop, GitHub Pages, Vercel hobby, or even a local static server).
- **Gemma 4 API**: uses a Google AI Studio API key on the free tier. No paid model is ever called; the only IDs in the code are `gemma-4-26b-a4b-it` and `gemma-4-31b-it`.
- No credit card is required by anything in this repository. If a host asks for one, pick a different static host.

### Guardrails that must not be changed accidentally

- Only the two Gemma 4 model IDs above are allowed (`ALLOWED_MODELS` in `worker/src/index.js`). Do not add Gemini or other model IDs as fallbacks.
- The pipeline is two calls: Call 1 (`gemma-4-26b-a4b-it`) is the only call that receives the image and returns triage + verbatim snippets + raw facts; Call 2 (`gemma-4-26b-a4b-it`, fallback `gemma-4-31b-it`) is text-only (no base64 image) with the rulepack and returns the strict JSON audit. The 26B MoE model is primary for both calls because 31B repeatedly returned `503`/`504` under upstream load. The three deterministic tools run directly in the Worker afterwards.
- If model function-calling is ever reintroduced, tool-calling requests must never include `responseMimeType` / `responseSchema`, and a JSON turn must omit `tools`. The current hot path does not send `tools` at all.
- Both calls use streaming (`generateContentStream`) and assemble the streamed text; primary model requests are capped at **35s** and fallback requests at **20s**. An attempt with no first chunk within **8s** (6s on fallback) is aborted and retried (up to 3 queued attempts). Fast HTTP 429/503 overload replies (under 6s) are retried quickly: up to 15 attempts on the primary (700ms apart) and 2 on the fallback (800ms apart), within a 45s primary / 25s fallback stage budget; other slow failures fall back immediately. Gemma 4 rejects `thinkingConfig`, so it is never sent.
- `GEMINI_API_KEY` is read only inside the Worker from `env.GEMINI_API_KEY`. Never expose it through a `VITE_*` variable or commit `worker/.dev.vars`.

---

## 2. Local runbook

### Worker

```bash
cd worker
npm install
cp .dev.vars.example .dev.vars
# put the real key in worker/.dev.vars:
# GEMINI_API_KEY=...
npm run check
npm run dev            # http://localhost:8787
```

Verify:

```bash
curl -s http://localhost:8787/api/health
# geminiConfigured must be true once .dev.vars has a key
```

### Web

```bash
cd web
npm install
npm run dev            # http://localhost:5173, proxies /api -> localhost:8787
```

Open the UI, load a demo sample, press **Audit this document**, and open **Gemma Inspector** to confirm the two model calls, latency, token counts and `toolsExecuted`.

If you run the production build locally against the local Worker:

```bash
# in web/.env.local (gitignored)
VITE_API_URL=
npm run build
npm run preview
```

### Local health and validation checks (no key needed)

```bash
curl -s http://localhost:8787/api/health
curl -s -X POST http://localhost:8787/api/audit \
  -H 'Content-Type: application/json' -d 'not-json'
# 400 INVALID_REQUEST
curl -s -X POST http://localhost:8787/api/audit \
  -H 'Content-Type: application/json' -d '{"language":"en"}'
# 400 INVALID_IMAGE
curl -s -X POST http://localhost:8787/api/audit \
  -H 'Content-Type: application/json' -d '{"language":"en","imageBase64":"aGVsbG8="}'
# 400 INVALID_IMAGE (magic bytes)
```

Without `GEMINI_API_KEY`, a structurally valid JPEG returns `503 SERVER_NOT_CONFIGURED`; the UI shows a localized error card explaining the missing secret.

---

## 3. Deploying the Worker

Prerequisites: a free Cloudflare account, `npx wrangler login` completed once, and a Google AI Studio key that can access both Gemma 4 models.

```bash
cd worker
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
# paste the key when prompted; it is stored as a Worker secret, not in wrangler.toml

# Optional but recommended for a public frontend: restrict CORS.
# Comma-separated origins, no trailing slashes.
npx wrangler secret put ALLOWED_ORIGIN
# e.g. https://redleans.pages.dev,http://localhost:5173

npx wrangler deploy
```

Wrangler prints the deployed URL, for example:

```
https://redleans-api.<your-subdomain>.workers.dev
```

`wrangler.toml` already contains:

```toml
name = "redleans-api"
main = "src/index.js"
compatibility_date = "2026-12-01"
compatibility_flags = ["nodejs_compat"]
```

### Post-deploy Worker checks

```bash
curl -s https://redleans-api.<your-subdomain>.workers.dev/api/health
```

Expected: `status: "ok"`, `geminiConfigured: true`, `models.triage: "gemma-4-26b-a4b-it"`, `models.audit: "gemma-4-26b-a4b-it"`, `models.fallback: "gemma-4-31b-it"`.

Then run a real audit from the local frontend by pointing it at the deployed Worker:

```bash
cd web
VITE_API_URL=https://redleans-api.<your-subdomain>.workers.dev npm run dev
```

If the Worker returns `GEMMA_AUTH_FAILED`, `GEMMA_MODEL_UNAVAILABLE` or `GEMMA_REQUEST_REJECTED`, re-check the key and that both Gemma 4 model IDs are available to it. Do not "fix" this by switching to another model; the error card and the Inspector show the exact code.

### Free-plan notes

- `npx wrangler deploy` does not require a paid plan for this Worker, and this code adds no storage or paid features.
- Cloudflare may show a first-run telemetry/login prompt. That is Wrangler's normal CLI behavior. Set `WRANGLER_HIDE_BANNER=true` if you want a quieter banner.
- If `wrangler deploy` complains about the compatibility date, keep a valid Cloudflare-supported date; the project was authored with `2026-12-01`.

---

## 4. Deploying the frontend

The frontend is a static Vite build. The only build-time setting is `VITE_API_URL`.

### Option A — split hosting (recommended)

1. Deploy the Worker (Section 3) and note its origin, **without** `/api` and **without** a trailing slash.
2. Build with that origin baked in:

   ```bash
   cd web
   VITE_API_URL=https://redleans-api.<your-subdomain>.workers.dev npm run build
   ```

3. Upload `web/dist` to any static host, for example Cloudflare Pages direct upload:

   ```bash
   npx wrangler pages deploy dist --project-name redleans
   ```

   Other zero-cost options: drag `dist` into Netlify Drop, or connect a GitHub repo to Pages/Netlify/Vercel with build command `npm run build` (root `web`) and env `VITE_API_URL` set to the Worker origin.
4. Put the resulting frontend origin(s) into the Worker's `ALLOWED_ORIGIN` secret, comma-separated, then redeploy or update the secret:

   ```bash
   cd worker
   npx wrangler secret put ALLOWED_ORIGIN
   # https://redleans.pages.dev,http://localhost:5173
   ```

   `ALLOWED_ORIGIN` defaults to `*` when unset. Setting it restricts which browser origins receive CORS headers; it does not add authentication.

### Option B — same origin

If you serve the SPA and `/api/*` from one origin (for example a reverse proxy or a Worker route serving static assets), leave `VITE_API_URL` empty and run `npm run build`. Requests then go to same-origin `/api/audit`. No CORS configuration is needed beyond the default.

### Static-host rewrite

Because the app is a single page with no client-side router, `index.html` is the only HTML entry. No SPA fallback rules are required for normal use.

### Rebuild rule

`VITE_API_URL` is inlined by Vite at build time. If the Worker URL changes, rebuild and re-upload `web/dist`. Changing `web/.env` alone has no effect on an already-built bundle.

---

## 5. Environment and secrets matrix

| Name | Where | Public? | Notes |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | `worker/.dev.vars` locally; Worker secret in production | No | Never prefix with `VITE_`, never put in `wrangler.toml` or `web/`. |
| `ALLOWED_ORIGIN` | Optional Worker secret or variable | No | Comma-separated origins. Empty/absent = `*`. |
| `VITE_API_URL` | `web/.env`, `web/.env.local`, or CI build env | Yes (bundled) | Worker origin only; do not append `/api`. |

`.gitignore` already excludes `node_modules/`, `dist/`, `.dev.vars`, `.env`, `.env.local`, `.wrangler/`, `*.log` and `.DS_Store`. If you deploy via Git integration, configure secrets in the host dashboard rather than committing them.

---

## 6. Live acceptance checklist

Run these after a real key is configured, ideally once locally and once against the deployed Worker.

### Worker / API

- [ ] `GET /api/health` → `200`, `geminiConfigured: true`, both model IDs listed.
- [ ] Demo 1 **Predatory PG Rent Agreement** → `verdict: "RED"`, `overallRiskScore >= 70`; clauses include `MTA-01`, `MTA-02`, `MTA-03`, `MTA-04` (and likely `MTA-05`); `financialExposure.totalRupees > 0`; `asymmetryAlerts` contains `MTA-03` with `gapDays: 53`, `higherDays: 60`, `lowerDays: 7`; `negotiationMessage` is non-empty.
- [ ] Demo 2 **Shady Internship Bond Offer** → `verdict: "RED"`; clauses include `ICA-74`, `ICA-27`, `EMP-01`, `EMP-02`, `EMP-03`; exposure includes the ₹2,50,000 bond; asymmetry alert `EMP-03` with 60 vs 0 days is RED.
- [ ] Demo 3 **Fair Standard Internship Offer** → `verdict: "GREEN"`, `overallRiskScore <= 34`, no RED/YELLOW groups, balanced negotiation message. (If the model flags a mild YELLOW, that is a prompt-quality issue to review, not a crash.)
- [ ] Telemetry: `triageModel` is one of the two Gemma 4 IDs (Call 1); `auditModel` is one of the two (Call 2); `calls[]` lists every attempt (normally two `ok` calls: `triage` then `audit`, possibly after some fast 503 retries); `fallbackTriggered` is false when the 26B primary handles both calls; `usageMetadata` totals are populated; `toolRoundTrips` is `0`; `toolsExecuted` lists all three tool names; `gemmaRequestedTools` is `[]`.
- [ ] Call 2 is text-only: the `audit` request in the Inspector/Worker timeline must not contain base64 image data, and it must be faster than the old image + tool round-trip flow. Healthy local target: about 5–15s total.
- [ ] Not-a-document test (meme, selfie, ID card, blank page) → `422 INVALID_DOCUMENT`; telemetry should show only the `triage` (Call 1) attempt(s), no `audit` stage.
- [ ] Blurry document → `422 INVALID_DOCUMENT`; no guesswork.
- [ ] Photo whose Call 1 snippets cannot be quoted exactly → `422 UNVERIFIABLE_DOCUMENT` with `droppedClauses`.
- [ ] Gujarati and Hindi reports render summary, clause explanations, fair rewrites, exposure labels, alerts and negotiation message in the chosen language; quotes remain verbatim from the English demo documents.
- [ ] Invalid requests return the documented JSON error shape with CORS headers.

### Frontend

- [ ] 360px, 375px and desktop widths: no horizontal overflow on upload, editor, error, report and Inspector states.
- [ ] Camera button opens the rear camera on a phone (`capture="environment"`).
- [ ] Blur and Black out strokes work with mouse and touch; Undo and Reset restore the canvas.
- [ ] Source size, edited JPEG size, saved percentage and pixel dimensions update before upload and in the Inspector.
- [ ] Allow an audit: the **Copy reply** button copies the negotiation message, and the preview expands cleanly.
- [ ] While scanning, **Cancel scan** aborts the request and returns to the idle editor without an error card.
- [ ] If the language is changed after a report exists, the scorecard shows the language-mismatch note; rescanning produces a report in the new language.
- [ ] Browser console shows no errors (ignore blocked Google Fonts requests on an offline network; the UI falls back to system fonts).

---

## 7. Troubleshooting

| Symptom / code | Likely cause | Fix |
| --- | --- | --- |
| `SERVER_NOT_CONFIGURED` (503) | Worker has no `GEMINI_API_KEY`. | Add `GEMINI_API_KEY` to `worker/.dev.vars` (local) or `wrangler secret put` (deployed); restart/redeploy. |
| `GEMMA_AUTH_FAILED` (502) | Key is invalid, revoked or restricted. | Re-issue the key in Google AI Studio, update the secret, check `/api/health`. |
| `GEMMA_MODEL_UNAVAILABLE` (502) | Key/region cannot access `gemma-4-26b-a4b-it` or `gemma-4-31b-it`. | Confirm model access for both IDs. Do not substitute Gemini or other models. |
| `GEMMA_REQUEST_REJECTED` (502) | Upstream rejected a request shape, including a model or config mismatch. Note: Gemma 4 rejects `thinkingConfig`, so the Worker omits it. | Inspect the Inspector's call timeline and Worker logs. If function-calling is ever added, keep `tools` and `responseMimeType` in separate calls. |
| `GEMMA_RATE_LIMITED` (429) | Free-tier quota exhaustion or burst. | Wait and retry; the Worker already retried fast 429/503 replies and tried the fallback Gemma model. Consider adding Cloudflare rate limiting if public. |
| `GEMMA_BUSY` (503) | Upstream 500/502/503/504/408 or a per-call timeout after fast 429/503 retries and fallback. | Retry later; nothing is stored, so resubmitting is safe. Fast overload bursts usually clear within a few seconds, which the primary retry loop covers. |
| `GEMMA_UNREACHABLE` or UI `NETWORK_ERROR` | Worker not running, wrong `VITE_API_URL`, or offline. | Confirm `curl <worker>/api/health`; in local dev ensure `npm run dev` is running in `worker/` and restart Vite after changing `.env`. |
| Browser CORS error | Frontend origin not in `ALLOWED_ORIGIN`. | Add the exact scheme+host+port (no trailing slash) to the comma-separated secret and redeploy. |
| `UNSUPPORTED_IMAGE` (415) or local "Use a JPEG…" alert | HEIC/other format selected. | Screenshot or convert to JPEG/PNG/WebP; on iPhone use the camera/screenshot path. |
| `UNVERIFIABLE_DOCUMENT` (422) | Call 1 extracted no usable snippets, or all clauses failed Quote-or-Drop (quote not a verbatim substring of a Call 1 snippet). | Retake the photo sharper, flatter, better lit, upright; or test with the demo samples. |
| `INVALID_DOCUMENT` (422) for a real agreement | Call 1 extraction/triage thinks the page is unreadable or not an agreement/offer. | Use a full, well-lit photo showing the clauses; avoid cropped title-only pages. |
| Local UI works but production build still calls localhost / wrong host | `VITE_API_URL` was not set at build time. | Rebuild with `VITE_API_URL=<worker origin>`; verify the value in the Inspector network response/URL or browser devtools. |
| Gujarati/Hindi text looks English | Report was generated before the language switch. | Rescan; or check the mismatch note on the scorecard. Quotes always stay in the document language. |

### Useful log locations

- Worker local log: terminal running `npm run dev` in `worker/` (or redirect it, e.g. to a temp file).
- Wrangler deployment logs: `npx wrangler tail` from `worker/` while reproducing an issue. Logs include only error codes/statuses, never the API key or the image.
- Vite dev log: terminal running `npm run dev` in `web/`.

---

## 8. Rollback and cleanup

- **Worker**: `cd worker && npx wrangler delete` (or delete the Worker in the Cloudflare dashboard). Secrets are removed with it and cannot be read back.
- **Frontend**: delete the Pages/Netlify/Vercel project or the uploaded `dist` files.
- **Local secrets**: delete `worker/.dev.vars` when finished. Revoke the Google AI Studio key if it was ever pasted anywhere public.
- **Data**: there is nothing to purge. The app keeps no accounts, database, uploads, logs of images, or audit history. Language preference lives only in the visitor's browser `localStorage` under `redleans-language`.

---

## 9. Publishing checklist (when you are ready)

- [ ] `worker/npm run check` passes.
- [ ] `web/npm run build` passes with zero errors/warnings.
- [ ] `git status` contains no `.dev.vars`, `.env`, `.env.local`, `dist/`, `node_modules/` or `.wrangler/`.
- [ ] Deployed `/api/health` reports `geminiConfigured: true`.
- [ ] `ALLOWED_ORIGIN` contains only your real frontend origins (plus `http://localhost:5173` if you still develop locally against the deployed Worker).
- [ ] `VITE_API_URL` matches the deployed Worker origin and the bundle has been rebuilt since it last changed.
- [ ] All three demo samples produce the expected verdicts (RED / RED / GREEN) and all three languages render correctly.
- [ ] You have not committed, pushed or deployed anything you did not intend to.

---

## 10. Verification record (local, 2026-12-28)

- `worker npm run check` and `web npm run build` pass.
- **Mocked two-call pipeline test**: intercepted the Gemini endpoint and ran the real Worker `fetch` handler. Call 1 carried the image; Call 2 was text-only with no `tools`. Synthetic RED PG returned `RED` / score 88, `MTA-01..05`, deterministic exposure ₹68,000, `MTA-03` asymmetry (60 vs 7 days, gap 53), an invented quote was dropped, and `toolsExecuted` listed all three tools with `toolRoundTrips: 0`. Synthetic GREEN internship returned `GREEN` / score 12 with balanced HR message. Gujarati summary and negotiation output rendered correctly.
- **Mocked UI suites (Playwright)**: upload/editor/error path at 390px and desktop, plus RED/GREEN report flow at 360px / 375px / 1280px in EN/GU/HI, passed with no overflow and no console/page errors.
## Verification record (local, 2026-12-28)

- **Worker syntax check**: `cd worker && npm run check` passes.
- **Frontend build**: `cd web && npm run build` passes.
- **Two-call pipeline (mocked upstream)**: a local harness intercepted the Gemini HTTP endpoint and exercised the real Worker handler end-to-end.
  - Call 1 (`gemma-4-26b-a4b-it`) was the only request containing `inlineData` (the image). Call 2 (`gemma-4-31b-it`) was text-only and contained no `tools`.
  - Synthetic RED PG agreement → `RED`, score 88, clauses `MTA-01..05`, deterministic exposure **₹68,000**, asymmetry alert `MTA-03` gap **53 days**, invented quote dropped by Quote-or-Drop, localized `gu` summary/negotiation, `toolRoundTrips: 0`, all three `toolsExecuted`.
  - Synthetic GREEN internship → `GREEN`, score 12, zero exposure/alerts, balanced HR negotiation message.
- **Live Gemma 4 end-to-end (2026-12-28)**: `POST /api/audit` returned **200** in **28.2 s** with the patched Worker.
  - Call 1 (`gemma-4-26b-a4b-it`) succeeded first attempt in 12.6 s with correct triage extraction.
  - Call 2 (`gemma-4-26b-a4b-it`) had one 503 error (625 ms) then succeeded on retry in 14.0 s with valid JSON: summary, 5 clauses (`MTA-01` RED, `MTA-02` RED, `MTA-03` RED, `MTA-04` RED, `MTA-05` YELLOW), score 85, exposure ₹93 000, asymmetry gap 53 days. No fallback triggered.
  - Retry policy: 15 attempts on primary (700 ms apart), 2 on fallback (800 ms apart); stage budget 100 s; first‑chunk idle abort after 8 s; degenerate‑output guard (repetition loops).
  - Streaming: `generateContentStream` used for both calls.
- **Browser UI suites (Playwright, mocked API)**: upload/editor/error flow at 390px/desktop and full RED/GREEN report flow at 360px/375px/1280px across EN/GU/HI passed with zero console/page errors, no horizontal overflow, working copy buttons, Inspector telemetry and language-mismatch note.

### Live `POST /api/audit` result (2026-12-28)
- **Wall time**: 28.2 s
- **Call 1**: triage extraction 12.6 s ok
- **Call 2**: 1st attempt 503 625 ms → 2nd attempt 14.0 s ok
- **Verdict**: RED / score 85 / 5 flagged clauses / exposure ₹93 000
- **Asymmetry**: `MTA-03` gap 53 days
- **Tools executed**: all three, `toolRoundTrips: 0`
- **Fallback**: not triggered; both calls stayed on `gemma-4-26b-a4b-it`

✅ You have not committed, pushed or deployed anything you did not intend to.

