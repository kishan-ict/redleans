import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Check,
  ChevronDown,
  ClipboardCopy,
  Cpu,
  LoaderCircle,
  X,
} from 'lucide-react';
import { formatBytes } from '../utils/imagePrep.js';

const DASH = '—';

function formatNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return DASH;
  return n.toLocaleString('en-IN');
}

function formatMs(value) {
  const n = Number(value);
  return Number.isFinite(n) ? `${Math.round(n).toLocaleString('en-IN')} ms` : DASH;
}

async function copyToClipboard(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path.
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-9999px';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function Tile({ label, children, mono = true, className = '' }) {
  return (
    <div className={`min-w-0 rounded-xl border-2 border-ink bg-paper p-3 ${className}`}>
      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-ink/55">{label}</p>
      <div className={`mt-1 break-words text-[13px] font-bold leading-snug ${mono ? 'font-mono' : 'font-display'}`}>
        {children}
      </div>
    </div>
  );
}

export default function GemmaInspector({ payload, scanning = false, copy, onClose }) {
  const inspector = copy.inspector;
  const [rawCopied, setRawCopied] = useState(false);
  const panelRef = useRef(null);
  const closeButtonRef = useRef(null);
  const rawTimerRef = useRef(0);

  // Lock background scroll, move focus into the drawer, trap Tab, close on Esc.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(
        panel.querySelectorAll('button:not([disabled]), summary, [href], [tabindex]:not([tabindex="-1"])'),
      ).filter((node) => node.getClientRects().length > 0);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(rawTimerRef.current);
    };
  }, [onClose]);

  const telemetry = payload?.telemetry || null;
  const errorCode = payload?.error?.code || null;
  const rawJson = payload ? JSON.stringify(payload, null, 2) : '';
  const rawJsonRef = useRef('');
  rawJsonRef.current = rawJson;

  const handleCopyRaw = async () => {
    if (!rawJsonRef.current) return;
    const ok = await copyToClipboard(rawJsonRef.current);
    setRawCopied(ok);
    window.clearTimeout(rawTimerRef.current);
    rawTimerRef.current = window.setTimeout(() => setRawCopied(false), 2200);
  };

  const compression = telemetry?.compression;
  const compressionSaved =
    compression?.savedPercent != null ? `−${compression.savedPercent}%` : DASH;
  const compressionSize =
    compression?.originalBytes && compression?.compressedBytes
      ? `${formatBytes(compression.originalBytes)} → ${formatBytes(compression.compressedBytes)}`
      : inspector.notAvailable;
  const fallbackTriggered = telemetry?.fallbackTriggered;
  const calls = Array.isArray(telemetry?.calls) ? telemetry.calls : [];
  const toolsExecuted = Array.isArray(telemetry?.toolsExecuted) ? telemetry.toolsExecuted : [];
  const gemmaRequestedTools = Array.isArray(telemetry?.gemmaRequestedTools) ? telemetry.gemmaRequestedTools : [];
  const usage = telemetry?.usageMetadata || {};
  const latency = telemetry?.latencyMs || {};

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="inspector-title">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
        className="animate-fade-in absolute inset-0 cursor-default bg-ink/55"
      />

      <aside ref={panelRef} className="inspector-panel animate-drawer-in relative flex h-dvh w-full flex-col border-l-2 border-ink bg-paper sm:w-[470px] sm:max-w-[92vw]">
        <header className="flex items-start justify-between gap-3 border-b-2 border-ink bg-cream px-4 py-4">
          <div className="flex min-w-0 items-start gap-2.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-ink bg-highlighter shadow-hard-sm">
              <Cpu size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="inspector-title" className="font-display text-xl font-bold leading-tight tracking-tight">
                {inspector.title}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-ink/60">{inspector.subtitle}</p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={inspector.close}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-ink bg-cream shadow-hard-sm transition-transform hover:bg-highlighter active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
          {!payload && scanning && (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-ink/35 bg-cream/60 p-6 text-center">
              <LoaderCircle size={34} className="animate-spin text-cobalt" aria-hidden="true" />
              <p className="font-display text-lg font-bold">{inspector.scanningTitle}</p>
              <p className="max-w-[30ch] text-sm leading-relaxed text-ink/65">{inspector.scanningText}</p>
            </div>
          )}

          {!payload && !scanning && (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-ink/35 bg-cream/60 p-6 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl border-2 border-ink bg-paper">
                <Activity size={24} aria-hidden="true" />
              </span>
              <p className="font-display text-lg font-bold">{inspector.emptyTitle}</p>
              <p className="max-w-[32ch] text-sm leading-relaxed text-ink/65">{inspector.emptyText}</p>
            </div>
          )}

          {payload && !telemetry && (
            <div className="mb-3 flex flex-col gap-1 rounded-2xl border-2 border-ink bg-cream p-3.5 shadow-hard-sm">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-crimson">
                {inspector.errorBadge}
              </p>
              <p className="break-words text-sm font-medium">{payload?.error?.message || inspector.notAvailable}</p>
            </div>
          )}

          {payload && telemetry && (
            <div className="space-y-4">
              {errorCode && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-ink bg-crimson px-3 py-2.5 text-ink">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
                    {inspector.errorBadge}
                  </span>
                  <span className="break-all font-mono text-xs font-bold">{errorCode}</span>
                </div>
              )}

              {/* Models + compression */}
              <div className="grid grid-cols-2 gap-2.5">
                <Tile label={inspector.triageModel}>{telemetry.triageModel || DASH}</Tile>
                <Tile label={inspector.auditModel}>{telemetry.auditModel || DASH}</Tile>
                <Tile label={inspector.fallback}>
                  {fallbackTriggered == null ? (
                    DASH
                  ) : (
                    <span
                      className={`inline-flex rounded-md border-2 border-ink px-2 py-0.5 font-mono text-[11px] font-bold leading-snug ${
                        fallbackTriggered ? 'bg-highlighter text-ink' : 'bg-mint text-ink'
                      }`}
                    >
                      {fallbackTriggered ? inspector.fallbackYes : inspector.fallbackNo}
                    </span>
                  )}
                </Tile>
                <Tile label={inspector.compression}>
                  <span className="block text-lg">{compressionSaved}</span>
                  <span className="mt-1 block break-words font-mono text-[10.5px] font-medium leading-relaxed text-ink/65">
                    {compression?.source ? `${compression.source} · ` : ''}
                    {compressionSize}
                  </span>
                </Tile>
              </div>

              {/* Latency */}
              <div className="rounded-2xl border-2 border-ink bg-cream p-3.5 shadow-hard-sm">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink/55">
                  {inspector.latency}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    [inspector.latencyTotal, latency.total],
                    [inspector.latencyTriage, latency.triage],
                    [inspector.latencyTools, latency.tools],
                    [inspector.latencyAudit, latency.audit],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg border-2 border-ink bg-paper px-2.5 py-2">
                      <span className="block font-mono text-[9.5px] font-bold uppercase tracking-wide text-ink/50">
                        {label}
                      </span>
                      <span className="mt-0.5 block font-mono text-[13px] font-bold">{formatMs(value)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Token usage */}
              <div className="rounded-2xl border-2 border-ink bg-cream p-3.5 shadow-hard-sm">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink/55">
                  {inspector.tokens}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {[
                    [inspector.tokenInput, usage.promptTokenCount],
                    [inspector.tokenOutput, usage.candidatesTokenCount],
                    [inspector.tokenThoughts, usage.thoughtsTokenCount],
                    [inspector.tokenTotal, usage.totalTokenCount],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-baseline justify-between gap-2 rounded-lg border-2 border-ink bg-paper px-2.5 py-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-ink/55">
                        {label}
                      </span>
                      <span className="font-mono text-sm font-bold">{formatNumber(value)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Deterministic tools */}
              <div className="rounded-2xl border-2 border-ink bg-cream p-3.5 shadow-hard-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink/55">
                    {inspector.tools}
                  </p>
                  <span className="rounded-full border-2 border-ink bg-paper px-2 py-0.5 font-mono text-[10px] font-bold">
                    {inspector.toolRoundTrips}: {Number.isFinite(Number(telemetry.toolRoundTrips)) ? telemetry.toolRoundTrips : 0}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {toolsExecuted.length > 0 ? (
                    toolsExecuted.map((name) => (
                      <span
                        key={name}
                        className="inline-flex items-center gap-1.5 rounded-lg border-2 border-ink bg-mint px-2 py-1 font-mono text-[10.5px] font-bold leading-tight"
                      >
                        <Check size={12} strokeWidth={3} aria-hidden="true" />
                        {name}
                      </span>
                    ))
                  ) : (
                    <span className="font-mono text-xs text-ink/55">{DASH}</span>
                  )}
                </div>
                <p className="mt-2.5 break-words text-[11px] leading-relaxed text-ink/60">
                  {inspector.gemmaRequested}:{' '}
                  <span className="font-mono text-[10.5px]">
                    {gemmaRequestedTools.length > 0 ? gemmaRequestedTools.join(', ') : DASH}
                  </span>
                </p>
                {telemetry.toolPhaseSkipped && (
                  <p className="mt-1.5 text-[11px] leading-relaxed text-ink/70">{inspector.toolPhaseSkipped}</p>
                )}
              </div>

              {/* Per-call timeline */}
              <details className="inspector-calls overflow-hidden rounded-2xl border-2 border-ink bg-cream shadow-hard-sm">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-3 [&::-webkit-details-marker]:hidden">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink/60">
                    {inspector.calls} ({calls.length})
                  </span>
                  <ChevronDown
                    size={18}
                    aria-hidden="true"
                    className="inspector-chevron shrink-0 transition-transform duration-150"
                  />
                </summary>
                <div className="border-t-2 border-ink p-3">
                  {calls.length === 0 ? (
                    <p className="text-xs text-ink/60">{inspector.callsEmpty}</p>
                  ) : (
                    <ul className="space-y-2">
                      {calls.map((call, index) => {
                        const ok = call.status === 'ok';
                        return (
                          <li
                            key={`${call.stage}-${call.model}-${call.attempt}-${index}`}
                            className="flex items-start justify-between gap-2 rounded-lg border border-ink/25 bg-paper px-2.5 py-2 font-mono text-[10.5px] leading-relaxed"
                          >
                            <span className="min-w-0">
                              <span className="font-bold">{call.stage}</span>
                              <span className="block break-all text-ink/60">
                                {call.model} · #{call.attempt}
                                {call.fallback ? ' · FB' : ''}
                              </span>
                            </span>
                            <span className="shrink-0 text-right">
                              <span
                                className={`inline-block rounded border border-ink px-1.5 py-0.5 text-[9.5px] font-bold ${
                                  ok ? 'bg-mint text-ink' : 'bg-crimson text-ink'
                                }`}
                              >
                                {ok ? 'OK' : `ERR${call.errorStatus ? ` ${call.errorStatus}` : ''}`}
                              </span>
                              <span className="mt-1 block text-ink/60">{formatMs(call.latencyMs)}</span>
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </details>
            </div>
          )}

          {/* Raw JSON */}
          <div className="mt-4 overflow-hidden rounded-2xl border-2 border-ink bg-ink text-paper shadow-hard">
            <div className="flex items-center justify-between gap-2 border-b border-paper/20 px-3.5 py-2.5">
              <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-paper/75">
                {inspector.rawTitle}
              </p>
              <button
                type="button"
                onClick={handleCopyRaw}
                disabled={!payload}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-paper/40 px-2.5 font-mono text-[10.5px] font-bold text-paper transition-colors hover:bg-paper/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {rawCopied ? (
                  <Check size={14} strokeWidth={3} aria-hidden="true" />
                ) : (
                  <ClipboardCopy size={14} aria-hidden="true" />
                )}
                {rawCopied ? inspector.rawCopied : inspector.rawCopy}
              </button>
            </div>
            {payload ? (
              <pre className="max-h-[22rem] overflow-auto p-3.5 font-mono text-[11px] leading-relaxed text-[#D8F3DF]">
                {rawJson}
              </pre>
            ) : (
              <p className="p-3.5 font-mono text-[11px] text-paper/50">{inspector.rawEmpty}</p>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
