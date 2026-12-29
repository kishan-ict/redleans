import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Copy,
  Info,
  Scale,
  ScanText,
  ShieldAlert,
} from 'lucide-react';

const SEVERITY_BADGE = {
  RED: 'bg-crimson text-ink',
  YELLOW: 'bg-highlighter text-ink',
  GREEN: 'bg-mint text-ink',
};

const SEVERITY_BAND = {
  RED: 'bg-crimson text-ink',
  YELLOW: 'bg-highlighter text-ink',
  GREEN: 'bg-mint text-ink',
};

const SEVERITY_BAR = {
  RED: 'bg-crimson',
  YELLOW: 'bg-highlighter',
  GREEN: 'bg-mint',
};

const GROUP_ORDER = ['RED', 'YELLOW', 'GREEN'];

const LOCAL_COPY = {
  en: {
    demoTag: 'Curated demo · Worker tools math',
    balancedNotice: 'Notice periods look balanced — no gap flagged between the two sides.',
    noFlags: 'No flagged clauses in this group.',
    outOf100: '/ 100',
    itemsCount: (n) => `${n} ${n === 1 ? 'clause' : 'clauses'}`,
  },
  gu: {
    demoTag: 'ક્યુરેટેડ ડેમો · Worker ટૂલની ગણતરી',
    balancedNotice: 'નોટિસ અવધિ સંતુલિત છે — બંને પક્ષ વચ્ચે કોઈ અંતર મળ્યું નથી.',
    noFlags: 'આ જૂથમાં કોઈ ફ્લેગ કલમ નથી.',
    outOf100: '/ 100',
    itemsCount: (n) => `${n} કલમ`,
  },
  hi: {
    demoTag: 'क्यूरेटेड डेमो · Worker टूल गणना',
    balancedNotice: 'नोटिस अवधि संतुलित है — दोनों पक्षों के बीच कोई अंतर नहीं मिला।',
    noFlags: 'इस समूह में कोई फ़्लैग क्लॉज़ नहीं है।',
    outOf100: '/ 100',
    itemsCount: (n) => `${n} क्लॉज़`,
  },
};

function formatRupees(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return '₹0';
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

function SeverityIcon({ severity, size = 16 }) {
  if (severity === 'RED') return <ShieldAlert size={size} aria-hidden="true" />;
  if (severity === 'YELLOW') return <AlertTriangle size={size} aria-hidden="true" />;
  return <CircleCheck size={size} aria-hidden="true" />;
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea copy.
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

function ClauseCard({ clause, sc, t }) {
  const severity = ['RED', 'YELLOW', 'GREEN'].includes(clause.severity) ? clause.severity : 'YELLOW';
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border-2 border-ink border-solid bg-cream shadow-hard-sm">
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink px-4 py-2.5 ${SEVERITY_BADGE[severity]}`}>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wide">
          <SeverityIcon severity={severity} size={15} />
          {sc.groups[severity].label}
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold">
          <span className="rounded border border-ink bg-cream px-1.5 py-0.5 text-ink">{clause.ruleId}</span>
          {clause.id && <span className="text-ink/70">{clause.id}</span>}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3.5 p-4">
        <h4 className="font-display text-xl font-bold leading-snug text-ink">{clause.title}</h4>

        <div className="rounded-xl border-2 border-ink border-solid bg-paper p-3">
          <p className="flex items-center gap-1.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink/60">
            <ScanText size={12} aria-hidden="true" />
            {sc.clause.quote}
          </p>
          <p className="mt-1.5 text-[13px] font-medium leading-relaxed text-ink">“{clause.quote}”</p>
        </div>

        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-ink/60">{sc.clause.why}</p>
          <p className="mt-1 text-sm leading-relaxed text-ink/85">{clause.explanation}</p>
        </div>

        <div className="mt-auto rounded-xl border-2 border-ink border-solid bg-mint/25 p-3">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-ink">{sc.clause.fair}</p>
          <p className="mt-1 text-sm font-medium leading-relaxed text-ink">{clause.fairRewrite}</p>
        </div>
      </div>
    </article>
  );
}

export default function Scorecard({ result, copy, uiLanguage }) {
  const [copyState, setCopyState] = useState('idle');
  const copyTimerRef = useRef(null);

  useEffect(() => {
    setCopyState('idle');
  }, [result]);

  useEffect(
    () => () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    },
    [],
  );

  if (!result) return null;

  const sc = copy.scorecard;
  const t = LOCAL_COPY[uiLanguage] || LOCAL_COPY.en;
  const verdict = ['RED', 'YELLOW', 'GREEN'].includes(result.verdict) ? result.verdict : 'YELLOW';
  const score = Number.isFinite(Number(result.overallRiskScore))
    ? Math.max(0, Math.min(100, Math.round(Number(result.overallRiskScore))))
    : 0;
  const verdictCopy = sc.verdicts[verdict] || sc.verdicts.YELLOW;
  const docLabel = copy.docTypes?.[result.docType] || result.docType || '—';
  const reportLangLabel = copy.languages?.[result.language] || result.language || '—';
  const uiLangLabel = copy.languages?.[uiLanguage] || uiLanguage || '—';
  const showMismatch = Boolean(result.language && uiLanguage && result.language !== uiLanguage);
  const exposure = result.financialExposure || { totalRupees: 0, items: [] };
  const exposureItems = Array.isArray(exposure.items) ? exposure.items : [];
  const alerts = Array.isArray(result.asymmetryAlerts) ? result.asymmetryAlerts : [];
  const clauses = Array.isArray(result.clauses) ? result.clauses : [];
  const message = typeof result.negotiationMessage === 'string' ? result.negotiationMessage : '';

  const handleCopy = async () => {
    if (!message) return;
    const ok = await copyText(message);
    setCopyState(ok ? 'copied' : 'failed');
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopyState('idle'), 2600);
  };

  return (
    <div className="space-y-6 text-ink">
      {/* Verdict hero */}
      <section className="brutal-card overflow-hidden" aria-label={verdictCopy.label}>
        <div className={`flex flex-wrap items-start justify-between gap-4 border-b-2 border-ink p-5 sm:p-6 ${SEVERITY_BAND[verdict]}`}>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border-2 border-ink bg-cream px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
                {sc.resultTag}
              </span>
              <span className="rounded-md border-2 border-ink bg-cream px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
                {docLabel}
              </span>
              <span className="rounded-md border-2 border-ink bg-cream px-2 py-0.5 font-mono text-[10px] font-bold text-ink">
                {reportLangLabel}
              </span>
            </div>
            <h3 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
              {verdictCopy.label}
            </h3>
            <p className="mt-1.5 max-w-[48ch] text-sm font-medium leading-relaxed text-ink sm:text-base">{verdictCopy.headline}</p>
          </div>

          <div className="shrink-0 rounded-2xl border-2 border-ink border-solid bg-cream px-4 py-3 text-center text-ink shadow-hard">
            <p className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-ink/65">{sc.scoreLabel}</p>
            <p className="mt-0.5 font-display text-4xl font-bold leading-none tracking-tight text-ink">
              {score}
              <span className="font-mono text-xs font-bold text-ink/55">{t.outOf100}</span>
            </p>
          </div>
        </div>

        <div className="h-3 w-full border-b-2 border-ink bg-paper" aria-hidden="true">
          <div className={`h-full border-r-2 border-ink transition-all duration-500 ${SEVERITY_BAR[verdict]}`} style={{ width: `${Math.max(4, score)}%` }} />
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-[15px] leading-relaxed text-ink sm:text-base">{result.summary}</p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {result.telemetry?.demoMode && (
              <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-highlighter px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wide text-ink">
                <ScanText size={12} aria-hidden="true" />
                {t.demoTag}
              </span>
            )}
          </div>

          {showMismatch && (
            <p className="mt-4 flex items-start gap-2 rounded-xl border-2 border-ink border-solid bg-paper p-3 text-xs leading-relaxed text-ink/80">
              <Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{sc.mismatch.body(reportLangLabel, uiLangLabel)}</span>
            </p>
          )}
        </div>
      </section>

      {/* Money at stake + Notice asymmetry */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="brutal-card flex flex-col p-5 sm:p-6" aria-label={sc.exposure.title}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-ink border-solid bg-highlighter font-display text-lg font-bold text-ink shadow-hard-sm">
                ₹
              </span>
              <h3 className="font-display text-xl font-bold text-ink">{sc.exposure.title}</h3>
            </div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-wide text-ink/55">{sc.exposure.totalLabel}</span>
          </div>

          <p className="mt-4 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            {formatRupees(exposure.totalRupees)}
          </p>

          {exposureItems.length > 0 ? (
            <ul className="mt-4 space-y-2.5">
              {exposureItems.map((item, index) => (
                <li key={`${item.ruleId}-${index}`} className="rounded-xl border-2 border-ink border-solid bg-paper p-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-bold leading-snug text-ink">{item.label}</p>
                    <span className="shrink-0 rounded-md border border-ink bg-crimson px-2 py-0.5 font-mono text-xs font-bold text-ink">
                      {formatRupees(item.amountRupees)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-ink/70">
                    <span className="mr-1.5 font-mono text-[10px] font-bold text-ink">[{item.ruleId}]</span>
                    {item.basis}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 flex items-start gap-2 rounded-xl border-2 border-dashed border-ink/40 bg-mint/15 p-3 text-sm leading-relaxed text-ink">
              <CircleCheck size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{sc.exposure.empty}</span>
            </p>
          )}

          <p className="mt-4 text-[11px] leading-relaxed text-ink/60">{sc.exposure.caption}</p>
        </section>

        <section className="brutal-card flex flex-col p-5 sm:p-6" aria-label={sc.alerts.title}>
          <div className="flex items-center gap-2.5">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-ink border-solid shadow-hard-sm ${alerts.length ? 'bg-crimson text-ink' : 'bg-mint text-ink'}`}>
              <Scale size={20} aria-hidden="true" />
            </span>
            <h3 className="font-display text-xl font-bold text-ink">{sc.alerts.title}</h3>
          </div>

          {alerts.length > 0 ? (
            <ul className="mt-4 space-y-3">
              {alerts.map((alert, index) => (
                <li key={`${alert.code}-${index}`} className="rounded-xl border-2 border-ink border-solid bg-paper p-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-lg border-2 border-ink px-2.5 py-1 font-mono text-xs font-bold ${
                        alert.severity === 'RED' ? 'bg-crimson text-ink' : 'bg-highlighter text-ink'
                      }`}
                    >
                      {alert.gapDays} {sc.alerts.gapUnit}
                    </span>
                    <span className="rounded-md border border-ink bg-cream px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink">
                      {alert.ruleId}
                    </span>
                    {alert.ratio ? (
                      <span className="font-mono text-[11px] font-bold text-ink/70">×{alert.ratio}</span>
                    ) : null}
                  </div>
                  <p className="mt-2.5 text-sm font-medium leading-relaxed text-ink">{alert.message}</p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 flex flex-1 items-start gap-2.5 rounded-xl border-2 border-dashed border-ink/40 bg-mint/15 p-4">
              <CircleCheck size={20} className="mt-0.5 shrink-0 text-ink" aria-hidden="true" />
              <p className="text-sm leading-relaxed text-ink">{t.balancedNotice}</p>
            </div>
          )}
        </section>
      </div>

      {/* Clause groups */}
      {GROUP_ORDER.map((group) => {
        const items = clauses.filter((clause) => (clause.severity || 'YELLOW') === group);
        if (items.length === 0) return null;
        const groupCopy = sc.groups[group];
        return (
          <section key={group} aria-label={groupCopy.label}>
            <div className="mb-3.5 flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-lg border-2 border-ink px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider ${SEVERITY_BADGE[group]}`}>
                    <SeverityIcon severity={group} size={14} />
                    {groupCopy.label} · {items.length}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl">
                  {groupCopy.heading}
                </h3>
                <p className="mt-1 max-w-[65ch] text-sm leading-relaxed text-ink/70">{groupCopy.hint}</p>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {items.map((clause) => (
                <ClauseCard key={clause.id || `${clause.ruleId}-${clause.quote}`} clause={clause} sc={sc} t={t} />
              ))}
            </div>
          </section>
        );
      })}

      {clauses.length === 0 && (
        <p className="rounded-2xl border-2 border-dashed border-ink/35 bg-cream p-4 text-sm text-ink/70">{t.noFlags}</p>
      )}

      {/* Counter-message */}
      {message && (
        <section className="brutal-card overflow-hidden" aria-label={sc.copyBlock.title}>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-ink bg-cobalt p-5 text-cream sm:p-6">
            <div className="min-w-0">
              <h3 className="font-display text-2xl font-bold leading-tight text-cream">{sc.copyBlock.title}</h3>
              <p className="mt-1 max-w-[62ch] text-sm leading-relaxed text-cream/90">{sc.copyBlock.subtitle}</p>
            </div>
            <button type="button" onClick={handleCopy} className="brutal-button shrink-0 bg-highlighter px-4 text-sm text-ink">
              {copyState === 'copied' ? <Check size={17} strokeWidth={3} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
              {copyState === 'copied' ? sc.copyBlock.copiedLabel : copyState === 'failed' ? sc.copyBlock.failedLabel : sc.copyBlock.button}
            </button>
          </div>

          <div className="p-5 sm:p-6">
            <div className="rounded-xl border-2 border-ink border-solid bg-paper p-4 font-body text-sm leading-relaxed whitespace-pre-wrap text-ink">
              {message}
            </div>
            {copyState !== 'idle' && (
              <p className={`mt-2.5 flex items-center gap-1.5 text-xs font-medium ${copyState === 'copied' ? 'text-ink' : 'text-ink'}`} role="status">
                {copyState === 'copied' ? <CircleCheck size={14} aria-hidden="true" /> : <CircleAlert size={14} aria-hidden="true" />}
                {copyState === 'copied' ? sc.copyBlock.copiedNote : sc.copyBlock.failedNote}
              </p>
            )}
            <details className="copy-preview mt-3">
              <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 font-mono text-xs font-bold text-ink underline decoration-2 underline-offset-2">
                {sc.copyBlock.preview}
                <ChevronDown size={14} className="copy-chevron transition-transform duration-150" aria-hidden="true" />
              </summary>
              <pre className="mt-2 overflow-x-auto rounded-xl border-2 border-ink border-solid bg-ink p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-paper">
                {message}
              </pre>
            </details>
          </div>
        </section>
      )}

      <p className="rounded-2xl border-2 border-dashed border-ink/35 bg-cream/80 px-4 py-3 text-xs leading-relaxed text-ink/70">
        {sc.disclaimer}
      </p>
    </div>
  );
}
