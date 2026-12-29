import { useEffect, useRef, useState } from 'react';
import { ScanText } from 'lucide-react';

const SEVERITY_UI = {
  RED: 'bg-crimson text-ink',
  YELLOW: 'bg-highlighter text-ink',
  GREEN: 'bg-mint text-ink',
};

export default function Scorecard({ result, copy, uiLanguage }) {
  if (!result) return null;

  const verdict = result.verdict || 'YELLOW';
  const severity = SEVERITY_UI[verdict] || SEVERITY_UI.YELLOW;

  return (
    <div className="brutal-card p-4">
      <h3 className="font-display text-xl font-bold">{result.title || 'Audit Result'}</h3>
      <p className="mt-2 text-cream/80">{result.verdict || '—'}</p>
      <p className="mt-2 text-cream/60">
        Doc Type: {result.docType || '—'}
      </p>
      <p className="mt-2 text-cream/60">
        Language: {result.language || 'en'}
      </p>
    </div>
  );
}
