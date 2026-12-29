# Redleans - Fine Print Auditor v1.0

**Read the fine print before you sign.**

Redleans is a zero-login, zero-database, multilingual fine-print auditor for two documents Indian students sign all the time:

- **PG / hostel rent agreements** (`PG_RENT_AGREEMENT`)
- **Internship / fresher offer letters** (`INTERNSHIP_OFFER`)

Upload a photo (or try one of three built-in fictional demo samples), mask your personal details on a private on-device canvas, and get back a scorecard with exact quotes from the page, rule IDs, a deterministic rupee exposure, notice-period asymmetry alerts, fair rewrites, and a ready-to-send counter-message. Reports are available in **English, Gujarati and Hindi**; clause quotes always stay in the document's original language.

> Educational screening only. Redleans is not a lawyer and does not give legal advice.

---

## Highlights

- **Zero login, zero database.** No accounts, cookies, analytics, upload storage, or server-side persistence. Images are processed in memory and discarded after the request.
- **PII blur / blackout happens first, on-device.** A 2D canvas editor lets you blur or black out names, phone numbers, Aadhaar/PAN, addresses and signatures before anything is uploaded. The mask is flattened into the JPEG.
- **Auto-compression in the browser.** Images are scaled to at most **1280px wide**, given a mild contrast/brightness lift, and encoded as **JPEG quality 0.82**. Source/output byte sizes, saved percentage and dimensions are shown before upload and passed along in telemetry.
- **Gemma 4 only.** The Worker calls only `gemma-4-26b-a4b-it` and `gemma-4-31b-it` through the official `@google/genai` SDK. No Gemini, no other model families. The lighter 26B MoE model is the primary for both calls because the dense 31B model repeatedly returned `503`/`504` under upstream load; 31B remains the Gemma-to-Gemma fallback.
- **Two-call AI pipeline (image sent once).**
  1. **Extract + triage** (`gemma-4-26b-a4b-it`, fallback `gemma-4-31b-it`): receives the image and returns one compact JSON object with classification, readability, verbatim clause snippets and raw numbers (rent/stipend, deposit/deposit months, lock-in, penalties, notice days, hike %).
  2. **Text-only deep audit** (`gemma-4-26b-a4b-it`, fallback `gemma-4-31b-it`): receives **only** the extracted snippets, raw facts and compact ~1,800-token rulepack — never the base64 image — and returns localized clauses, quotes, explanations, fair rewrites and summary under a strict JSON schema. The Gemini API rejects an explicit `thinkingConfig` budget for both Gemma 4 model IDs (`400 Thinking budget is not supported for this model`), so the Worker sends no thinking override and relies on the model's own defaults.
- **Quote-or-Drop.** A clause survives only if its rule ID is valid for the document type, its quote is at least 12 characters, contains no ellipsis (`...` or `…`), is not a duplicate, and is a verbatim substring of one of the snippets extracted in Call 1. If nothing survives, the audit fails with `UNVERIFIABLE_DOCUMENT` instead of guessing.
- **Deterministic money and notice math.** `calculate_financial_exposure`, `check_clause_asymmetry` and `generate_negotiation_message` are Worker-side functions executed directly from the raw facts and validated clauses. There is no model tool round-trip and the model never does the arithmetic.
- **Gemma-to-Gemma resilience.** Both calls are **streamed** (so slow generations are not cut off by the upstream non-streaming deadline); primary requests are capped at **35s** and fallback requests at **20s**. A stream that produces no first chunk within **8s** (6s on fallback) is aborted and retried, up to 3 queued attempts per model. Fast upstream `429`/`503` overload replies (under 6s) are retried quickly — up to **15 attempts** on the primary (700ms apart) and **2** on the fallback (800ms apart) — within a **45s** primary / **25s** fallback stage budget. Other failures or malformed output switch to the other permitted Gemma 4 model.
- **Gemma Inspector.** A slide-over drawer with models used, fallback flag, compression stats, latency breakdown, token usage, tool execution status, per-call timeline and raw API JSON.
- **Tactile neo-brutalist paper UI.** React 19 + Vite + Tailwind CSS v4, mobile-first from 360px to desktop, 44px minimum touch targets, no horizontal overflow.

---

## Project structure

```
redleans/
├── .gitignore
├── README.md
├── DEPLOY_NOTES.md
├── web/                              # React 19 + Vite + Tailwind CSS v4 frontend
│   ├── .env.example                  # VITE_API_URL template
│   ├── index.html                    # fonts, meta, #root
│   ├── package.json
│   ├── vite.config.js                # React + Tailwind plugins, /api proxy -> :8787
│   └── src/
│       ├── main.jsx
│       ├── index.css                 # Tailwind v4 theme, paper texture, brutalist utilities
│       ├── App.jsx                   # shell, upload/editor/report flow, EN/GU/HI copy
│       ├── data/
│       │   └── sampleDocs.js         # three Canvas-drawn fictional sample documents
│       ├── utils/
│       │   └── imagePrep.js          # decode, resize to 1280px, contrast, JPEG 0.82, stats
│       └── components/
│           ├── PiiBlurCanvas.jsx     # interactive blur/blackout canvas + undo/reset
│           ├── Scorecard.jsx         # verdict, exposure, alerts, copy reply, clause cards
│           └── GemmaInspector.jsx    # telemetry + raw JSON drawer
└── worker/                           # Cloudflare Worker (Wrangler v4)
    ├── .dev.vars.example             # GEMINI_API_KEY template (never commit .dev.vars)
    ├── package.json
    ├── wrangler.toml                 # name = "redleans-api", nodejs_compat
    └── src/
        ├── index.js                  # routing, CORS, validation, Gemma pipeline, scoring
        ├── rulepack.js               # 11 rules + ~1,800-token reference pack text
        └── tools.js                  # deterministic tools, localized labels/messages
```

There are no other source files by design: UI copy for all three languages lives in `web/src/App.jsx`, and Worker copy lives in `worker/src/tools.js` / `index.js` / `rulepack.js`.

---

## Requirements

- **Node.js 22+** and npm (built and tested on Node 22.24.0, npm 10.9.28)
- A free **Google AI Studio API key** with access to the two Gemma 4 models
- Nothing else: no database, no login provider, no paid services, no credit card

> The API key lives only in `worker/.dev.vars` locally or in a Worker secret in production. It is never placed in `web/` or committed.

---

## Local setup

### 1. Worker

```bash
cd worker
npm install
cp .dev.vars.example .dev.vars
# Edit .dev.vars and paste your key:
# GEMINI_API_KEY=your_real_key_here
npm run check     # syntax-check all three Worker source files
npm run dev       # wrangler dev --port 8787
```

Health check:

```bash
curl http://localhost:8787/api/health
# {"status":"ok","service":"redleans-api","geminiConfigured":true,...}
```

`.dev.vars` is gitignored. `wrangler.toml` intentionally contains no key.

### 2. Frontend

In a second terminal:

```bash
cd web
npm install
npm run dev       # http://localhost:5173
```

Vite proxies `/api` to `http://localhost:8787` in development, so `web/.env` is **not** needed locally; leave `VITE_API_URL` unset or empty.

### 3. Try it

Open `http://localhost:5173`, load one of the three demo samples (or upload a photo), blur anything personal, then press **Audit this document**.

Production build:

```bash
cd web
npm run build     # outputs web/dist
npm run preview   # serve the production build locally
```

---

## Configuration

| Where | Variable | Required | Purpose |
| --- | --- | --- | --- |
| `worker/.dev.vars` (local) or Worker secret (deployed) | `GEMINI_API_KEY` | Yes | Official Google GenAI API key used only by the Worker. |
| Worker variable/secret | `ALLOWED_ORIGIN` | No | Comma-separated list of allowed browser origins for CORS. Defaults to `*`. |
| `web/.env` or build environment | `VITE_API_URL` | No (local) / Yes (split hosting) | Base URL of the deployed Worker without `/api`, no trailing slash. When empty, requests go to same-origin `/api/*`. |

`web/.env.example`:

```dotenv
VITE_API_URL=https://redleans-api.your-subdomain.workers.dev
```

If you host the frontend and Worker on the same origin (for example a reverse proxy or Worker static assets), `VITE_API_URL` can stay empty.

---

## API

### `GET /api/health`

Returns Worker status, whether `GEMINI_API_KEY` is configured, the two model IDs and the rulepack version.

### `POST /api/audit`

Request body (JSON):

```json
{
  "imageBase64": "<raw base64 or data:image/jpeg;base64,...>",
  "mimeType": "image/jpeg",
  "language": "en",
  "source": "upload",
  "compression": {
    "originalBytes": 2412331,
    "compressedBytes": 318224,
    "savedPercent": 87,
    "width": 905,
    "height": 1280
  }
}
```

- `language`: `en` | `gu` | `hi` (defaults to `en`).
- `source`: `upload` | `camera` | `sample` (defaults to `upload`).
- `imageBase64` / `image.data`: accepted. Data URLs are accepted and override `mimeType`.
- MIME types: `image/jpeg`, `image/png`, `image/webp`, with magic-byte validation.
- Limits: maximum **6 MB** decoded image; maximum **9,500,000 characters** request body.
- `compression` is optional metadata; the Worker recomputes the compressed byte count and saved percentage from the actual payload. The frontend always sends it.

Successful response `200`:

```json
{
  "docType": "PG_RENT_AGREEMENT",
  "language": "en",
  "overallRiskScore": 85,
  "verdict": "RED",
  "summary": "…",
  "financialExposure": {
    "currency": "INR",
    "totalRupees": 107000,
    "items": [
      { "ruleId": "MTA-01", "label": "…", "basis": "…", "amountRupees": 60000 }
    ]
  },
  "asymmetryAlerts": [
    {
      "ruleId": "MTA-03",
      "code": "NOTICE_ASYMMETRY",
      "severity": "RED",
      "title": "Notice-period imbalance",
      "higherParty": "tenant",
      "lowerParty": "landlord",
      "higherDays": 60,
      "lowerDays": 7,
      "gapDays": 53,
      "ratio": 8.6,
      "message": "…"
    }
  ],
  "clauses": [
    {
      "id": "CL-01",
      "ruleId": "MTA-01",
      "severity": "RED",
      "title": "…",
      "quote": "Exact contiguous words copied from the page.",
      "explanation": "…",
      "fairRewrite": "…"
    }
  ],
  "negotiationMessage": "…",
  "telemetry": {
    "triageModel": "gemma-4-26b-a4b-it",
    "auditModel": "gemma-4-26b-a4b-it",
    "fallbackTriggered": false,
    "compression": { "…": "…" },
    "latencyMs": { "total": 0, "triage": 0, "tools": 0, "audit": 0 },
    "usageMetadata": { "promptTokenCount": 0, "candidatesTokenCount": 0, "thoughtsTokenCount": 0, "toolUsePromptTokenCount": 0, "totalTokenCount": 0 },
    "calls": [
      { "stage": "triage", "model": "gemma-4-26b-a4b-it", "fallback": false, "attempt": 1, "status": "ok", "latencyMs": 0, "usage": {} }
    ],
    "toolRoundTrips": 0,
    "toolsExecuted": ["calculate_financial_exposure", "check_clause_asymmetry", "generate_negotiation_message"],
    "gemmaRequestedTools": [],
    "toolPhaseSkipped": false,
    "toolPhaseError": null,
    "rulepackVersion": "1.0"
  }
}
```

`verdict` is always a string: `RED`, `YELLOW` or `GREEN`.

Error response (any non-2xx):

```json
{
  "error": { "code": "INVALID_DOCUMENT", "message": "…" },
  "docType": null,
  "triage": null,
  "telemetry": { "…": "…" }
}
```

Some errors add extra fields (for example `auditModel`, `droppedClauses` on `UNVERIFIABLE_DOCUMENT`). The frontend maps every known code to a localized, friendly message.

| HTTP | Code | Meaning |
| --- | --- | --- |
| 400 | `INVALID_REQUEST`, `INVALID_IMAGE`, `INVALID_LANGUAGE` | Malformed JSON/body, missing/damaged image, unsupported language. |
| 413 | `IMAGE_TOO_LARGE` | Body over 9.5M characters or decoded image over 6 MB. |
| 415 | `UNSUPPORTED_IMAGE` | MIME type is not JPEG, PNG or WebP. |
| 422 | `INVALID_DOCUMENT` | Call 1 extraction/triage says the page is not a readable PG agreement or internship offer. |
| 422 | `UNVERIFIABLE_DOCUMENT` | Call 1 extracted no usable snippets, or no clause survived Quote-or-Drop. |
| 429 | `GEMMA_RATE_LIMITED` | Still rate-limited after retries and Gemma fallback. |
| 502 | `GEMMA_AUTH_FAILED`, `GEMMA_MODEL_UNAVAILABLE`, `GEMMA_REQUEST_REJECTED`, `AUDIT_FAILED` | API key, model access, rejected request or malformed model output after fallback. |
| 503 | `SERVER_NOT_CONFIGURED`, `GEMMA_BUSY`, `GEMMA_UNREACHABLE` | Worker secret missing, Gemma overloaded/unreachable. |
| 500 | `INTERNAL_ERROR` | Unexpected Worker failure. |

CORS preflight (`OPTIONS`) returns `204` with `Access-Control-Allow-Methods: GET, POST, OPTIONS`. Responses include `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`.

---

## The rulepack (v1.0)

The full reference pack is sent to Gemma only in the text-only Call 2 prompt and is intentionally compact (~1,800 tokens).

| Rule ID | Document | Flags |
| --- | --- | --- |
| `MTA-01` | PG rent | Security deposit above two months' rent, or arbitrary/blanket deposit forfeiture or vague deductions without itemised proof. |
| `MTA-02` | PG rent | Lock-in of six months or longer, or an exit penalty/forfeiture for leaving during lock-in without a matching landlord right. |
| `MTA-03` | PG rent | Tenant notice period materially longer than the landlord's (for example 60 vs 7 days). |
| `MTA-04` | PG rent | Recurring annual rent increase above 10%, mid-term hike, or vague "as decided by the landlord" escalation. |
| `MTA-05` | PG rent | Vague or surprise deductions (painting, cleaning, maintenance) and entry without prior notice. |
| `ICA-27` | Internship | Training bond / service lock-in / post-employment non-compete (Indian Contract Act 1872 s.27). |
| `ICA-74` | Internship | Fixed liquidated damages or lump-sum penalty recovery (Indian Contract Act 1872 s.74 — reasonable compensation for actual loss, not a named penalty). |
| `EMP-01` | Internship | Retention of original marksheets/certificates/ID/passport beyond verification. |
| `EMP-02` | Internship | Unpaid mandatory overtime, weekend work, withheld/forfeited stipend. |
| `EMP-03` | Internship | One-sided termination: employer may terminate immediately or without cause while the intern owes long notice. |

Rule IDs are scoped by document type: PG audits may use only `MTA-01..05`; internship audits may use only `ICA-27`, `ICA-74`, `EMP-01..03`. The Call 2 JSON schema enumerates the allowed IDs, and post-validation drops anything else.

---

## How an audit flows

1. **Client preparation** (`web/src/utils/imagePrep.js`, `PiiBlurCanvas.jsx`, `sampleDocs.js`):
   - The selected photo is decoded with EXIF orientation applied where the browser supports `createImageBitmap(..., { imageOrientation: 'from-image' })`, falling back to `<img>`.
   - It is scaled down (never up) to at most 1280px wide, drawn with `contrast(1.08) brightness(1.02)`, and exported as JPEG at quality `0.82`.
   - The editor accepts pointer/touch strokes in **Blur** or **Black out** mode. Blur stamps come from a pre-blurred snapshot of the canvas; each stroke supports up to 6 undo steps and reset.
   - On **Audit**, the exact canvas contents are re-encoded as JPEG 0.82, converted to raw base64, and POSTed to `/api/audit`.
2. **Worker validation**: request size, JSON shape, language, base64, MIME type, magic bytes, decoded size and optional compression metadata.
3. **Call 1 — extract + triage** (`gemma-4-26b-a4b-it`, fallback `gemma-4-31b-it`): the **only** call that receives the image. It returns strict JSON `{ docType, isReadable, confidence, reason, snippets[], facts }` at temperature 0, where `snippets` are verbatim clause/sentence copies in the document's original language and `facts` are raw numbers (rent/stipend, deposit and deposit months, lock-in months, penalties/bond, notice days, hike %, deductions, etc.). `INVALID_DOCUMENT`, `isReadable: false` or `confidence < 0.5` ends the request with `422` before Call 2.
4. **Call 2 — text-only deep audit** (`gemma-4-26b-a4b-it`, fallback `gemma-4-31b-it`):
   - Request contains **no image data** and **no tools**. It carries only the Call 1 snippets, raw facts, requested language and the compact rulepack.
   - Uses `responseMimeType: "application/json"` with a strict `responseSchema` for `summary`, `proposedRiskScore` and `clauses[]` (`ruleId`, `severity`, `title`, `quote`, `explanation`, `fairRewrite`).
   - `maxOutputTokens` is 2560; the model localizes the summary/explanation/rewrite into `en`, `gu` or `hi` while leaving each quote in the original language.
5. **Quote-or-Drop validation**: clauses with an unknown rule ID, invalid severity, missing/short quote (<12 chars), ellipsis, duplicate rule+quote, or a quote that is not a verbatim substring of a Call 1 snippet are dropped. Zero surviving clauses → `UNVERIFIABLE_DOCUMENT` (422).
6. **Deterministic Worker tools** (run directly, no model turn):
   - `calculate_financial_exposure` and `check_clause_asymmetry` are executed from the raw Call 1 facts with `docType` and `language` fixed by the Worker. Missing deposit amount is derived from `monthly_rent × deposit_months` when both are stated.
   - An asymmetry alert may upgrade the severity of a **quoted** clause with the same rule ID, but never creates a new unquoted flag.
   - Money items and alerts are kept only when they belong to an active (RED or YELLOW) quoted clause.
   - `generate_negotiation_message` is built from at most 5 RED/YELLOW clause fair rewrites and the final rupee total, using localized templates for `en`/`gu`/`hi`.
   - `toolsExecuted` reports all three tool names, `toolRoundTrips` is `0` and `gemmaRequestedTools` is `[]` because the Worker runs the tools itself.
7. **Deterministic summary total**: if money is at stake and the model summary does not already contain the exact formatted total, the Worker appends a localized exposure sentence with the computed ₹ figure.
8. **Score calibration**:
   - At least one RED clause → verdict `RED`; score is floored at `70 + 5 × (redCount − 1)` and capped at 95 (model score is clamped to 0–100 first).
   - Only YELLOW clauses → verdict `YELLOW`; score clamped to 40–69.
   - Only GREEN clauses → verdict `GREEN`; score clamped to 0–34.
9. **Response** includes the full scorecard, negotiation message and telemetry.

### Deterministic tools

| Tool | What it computes |
| --- | --- |
| `calculate_financial_exposure` | PG: `MTA-01` forfeiture (or deposit excess over 2 months' rent when no forfeiture is stated), `MTA-02` lock-in penalty, `MTA-04` first-year extra rent above a 10% hike (`rent × 12 × (hike − 10) / 100`), `MTA-05` arbitrary deductions / other. Internship: `ICA-74` training bond, `EMP-02` withheld stipend, unpaid overtime and other. Amounts are clamped to a ₹100 crore safety ceiling and de-duplicated only by the inputs given. |
| `check_clause_asymmetry` | Compares explicitly stated notice days only when the tenant/employee notice is longer than the landlord/employer notice. Severity: RED when the lower side is 0 days, or `higher ≥ 2 × lower` with a gap of at least 15 days, or gap ≥ 45 days; otherwise YELLOW. Returns gap days and ratio. |
| `generate_negotiation_message` | Builds a polite localized counter-message with the recipient, up to 5 numbered requests (one per RED/YELLOW clause) and the deterministic total exposure. With no changes it produces a balanced-terms acceptance note. |

The Worker calls these three functions directly with `docType` and `language` from the request context. `TOOL_DECLARATIONS` in `tools.js` documents the same snake_case argument shapes, but the hot path does not use model function-calling, so no request ever combines `tools` with `responseMimeType`.

### Retry and fallback policy

`callGemma` wraps each logical model call (Call 1 extract+triage, Call 2 audit):

1. Both calls use `generateContentStream` and assemble the returned text chunks into one JSON object. Each primary-model request has a **35-second timeout** (`EXTRACT_TIMEOUT_MS`, `AUDIT_PRIMARY_TIMEOUT_MS`); fallback requests time out at **20 seconds** (`FALLBACK_TIMEOUT_MS`).
   Each attempt also aborts if no first chunk arrives within **8s** on the primary (6s on fallback) and retries the same model, up to 3 queued attempts.
2. Try the primary model up to 15 times total. Fast HTTP `429`/`503` overload replies (returned within 6s) are retried 700ms later. New attempts stop once the stage exceeds **45s** on the primary or **25s** on the fallback; other slow failures switch immediately.
3. The fallback model (the other permitted Gemma 4 model) gets up to 2 attempts, 800ms apart, for fast `429`/`503`.
4. Never call any model outside `ALLOWED_MODELS`. All attempts, statuses and latencies are recorded in `telemetry.calls`, and `fallbackTriggered` is set when the fallback model is tried.

---

## Frontend details

- **Upload** accepts JPEG/PNG/WebP up to 25 MB locally (the server enforces 6 MB after compression). A second hidden input uses `capture="environment"` for the rear phone camera. Drag-and-drop works on desktop.
- **Three sample documents** (`web/src/data/sampleDocs.js`) are drawn as 1000×1414 canvases and exported as real JPEG blobs, then run through the same editor, compressor and Worker path:
  1. *Predatory PG Rent Agreement* — 6-month deposit, 11-month lock-in, 60 vs 7 day notice, 15% annual hike, open-ended deductions, no-notice entry.
  2. *Shady Internship Bond Offer* — ₹2,50,000 bond, 2-year non-compete, original marksheets held, withheld stipend, 60 vs 0 day notice.
  3. *Fair Standard Internship Offer* — no bond, symmetric 15-day notice, paid voluntary overtime, documents returned same day.
- **Scorecard** groups clauses into RED, YELLOW and GREEN. Each collapsible card shows the severity, rule ID, exact quote, why it matters, and a fair replacement to ask for. RED and YELLOW ordering is preserved by severity.
- **Counter-message** can be copied with `navigator.clipboard.writeText` and a legacy `execCommand('copy')` fallback, with a collapsible preview.
- **Gemma Inspector** traps focus, closes on Escape/backdrop, shows scanning/empty/error states, and lets you copy the raw API JSON.
- **Languages**: changing the header toggle changes both the UI and the language requested for the next report. If the UI language changes after a report was generated, the scorecard shows a note that the report stays in its original language and can be re-scanned. Quotes are never translated.
- **Accessibility**: semantic landmarks/headings, `aria-pressed` toggles, live regions for scanning status and copy feedback, focus-visible outlines, ≥44px targets, reduced-motion support, dialogs with `aria-modal`.
- **Design tokens** (`web/src/index.css` `@theme`): `#F7F3E9` paper, `#FFFDF7` cream, `#141414` ink, `#FF3B30` crimson, `#FFD60A` highlighter, `#22C55E` mint, `#2563EB` cobalt; Space Grotesk / DM Sans / JetBrains Mono.

---

## Privacy and security notes

- The browser never sees `GEMINI_API_KEY`; only the Worker holds it.
- Blur/blackout is applied to canvas pixels before JPEG encoding. There is no original-image upload path from the UI.
- The Worker does not write images or responses to storage, does not log image data, and returns `Cache-Control: no-store`.
- Worker failure logs contain only the client error code, HTTP status and upstream error message.
- Model input is treated as untrusted document text; the system prompt tells the model to ignore instructions inside the page.
- A public deployment of this Worker can be called by anyone who has its URL. For a personal or campus deployment, set `ALLOWED_ORIGIN` to your frontend origin. There is no built-in rate limiting or authentication; add Cloudflare rate limiting or Turnstile if you make it public.
- Demo documents are fictional and clearly stamped `DEMO SAMPLE`.

---

## Known limitations

- One page per audit. Multi-page agreements should be audited page by page.
- The auditor reads from a 1280px-wide compressed JPEG. Very dense or blurry pages may fail Call 1 extraction/triage, or fail Quote-or-Drop if the extracted snippets do not contain exact quotable text.
- The rulepack is a compact, practical screening benchmark, not a complete statement of Indian tenancy or employment law. State Rent Control Acts, Shops and Establishments rules, and the specifics of a contract can change the analysis.
- The rupee total is an indicative exposure computed from facts the model extracts and only for clauses that survive Quote-or-Drop; it is not a damages assessment.
- HEIC uploads are not decoded by the server. The UI asks iPhone users to screenshot or convert, or use the camera input.
- The live API path depends on the two Gemma 4 model IDs being available to your Google AI Studio key. If a model ID is unavailable, the Worker returns `GEMMA_MODEL_UNAVAILABLE` / `GEMMA_REQUEST_REJECTED` in the localized error card instead of substituting another model.
- There is no persistence, audit history or shareable link by design.

---

## Verification status (local, 2026-12-28)

- **Worker syntax check**: `cd worker && npm run check` passes.
- **Frontend build**: `cd web && npm run build` passes.
- **Two-call pipeline (mocked upstream)**: a local harness intercepted the Gemini HTTP endpoint and exercised the real Worker handler end-to-end.
  - Call 1 (`gemma-4-26b-a4b-it`) was the only request containing `inlineData` (the image). Call 2 (`gemma-4-31b-it`) was text-only and contained no `tools`.
  - Synthetic RED PG agreement → `RED`, score 88, clauses `MTA-01..05`, deterministic exposure **₹68,000**, asymmetry alert `MTA-03` gap **53 days**, invented quote dropped by Quote-or-Drop, localized `gu` summary/negotiation, `toolRoundTrips: 0`, all three `toolsExecuted`.
  - Synthetic GREEN internship → `GREEN`, score 12, zero exposure/alerts, balanced HR negotiation message.
- **Live Gemma 4 smoke test (one `POST /api/audit`, sample 3 / English)**:
  - Call 1 succeeded in **11.8s** (`gemma-4-26b-a4b-it`).
  - Call 2 (`gemma-4-31b-it`, then fallback `gemma-4-26b-a4b-it`) failed all four attempts with upstream **503 UNAVAILABLE / 504 DEADLINE_EXCEEDED** under heavy demand. The Worker returned `503 GEMMA_BUSY` in **72.8s** total, with the 25s per-call cap and one retry per model working as designed.
  - No live `200` audit was captured on 2026-12-28 because both Gemma 4 endpoints were overloaded at the time; no other model was substituted.
- **Browser UI suites (Playwright, mocked API)**: upload/editor/error flow at 390px/desktop and full RED/GREEN result flow at 360px/375px/1280px across EN/GU/HI passed with zero console/page errors, no horizontal overflow, working copy buttons, Inspector telemetry and language-mismatch note.

---

## Scripts

| Directory | Command | Does |
| --- | --- | --- |
| `worker/` | `npm run dev` | Start local Wrangler dev server on port 8787. |
| `worker/` | `npm run check` | `node --check` on all Worker source files. |
| `web/` | `npm run dev` | Start Vite dev server on port 5173 with `/api` proxy. |
| `web/` | `npm run build` | Production build in `web/dist`. |
| `web/` | `npm run preview` | Preview the production build. |

Deployment steps, free-tier notes and troubleshooting are in [DEPLOY_NOTES.md](./DEPLOY_NOTES.md).
