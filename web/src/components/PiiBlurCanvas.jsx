import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  AlertTriangle,
  Brush,
  LoaderCircle,
  LockKeyhole,
  RotateCcw,
  Square,
  Undo2,
} from 'lucide-react';
import {
  JPEG_QUALITY,
  compressionStats,
  exportCanvasJpeg,
  formatBytes,
  prepareBlurBase,
} from '../utils/imagePrep.js';

const MIN_BRUSH = 4;
const MAX_BRUSH = 16;
const MAX_UNDO = 6;
const TAU = Math.PI * 2;

function cloneCanvas(source) {
  const copy = document.createElement('canvas');
  copy.width = source.width;
  copy.height = source.height;
  copy.getContext('2d').drawImage(source, 0, 0);
  return copy;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Interactive HTML5 Canvas PII editor.
 * The visible canvas is the final 1280px-max, contrast-boosted base; strokes
 * edit it in place, and exportPrepared() encodes exactly what is on screen as
 * JPEG q0.82. Aadhaar numbers, phone numbers and addresses never leave the
 * device un-blurred.
 */
const PiiBlurCanvas = forwardRef(function PiiBlurCanvas(
  { file, copy, disabled = false, onReadyChange },
  ref,
) {
  const [phase, setPhase] = useState('loading');
  const [mode, setMode] = useState('blur');
  const [brushPct, setBrushPct] = useState(8);
  const [stats, setStats] = useState(null);
  const [canUndo, setCanUndo] = useState(false);
  const [hasEdits, setHasEdits] = useState(false);

  const canvasRef = useRef(null);
  const baseCanvasRef = useRef(null);
  const undoStackRef = useRef([]);
  const blurredStrokeRef = useRef(null);
  const pendingSegmentsRef = useRef([]);
  const rafRef = useRef(0);
  const drawingRef = useRef(false);
  const activePointerRef = useRef(null);
  const lastPointRef = useRef(null);
  const strokeModeRef = useRef('blur');
  const strokeBrushRef = useRef(8);
  const modeRef = useRef('blur');
  const brushRef = useRef(8);
  const readyRef = useRef(false);
  const sizesRef = useRef({ width: 0, height: 0, originalBytes: 0 });

  useEffect(() => {
    modeRef.current = mode;
    brushRef.current = brushPct;
  }, [mode, brushPct]);

  const flushPending = useCallback(() => {
    const queue = pendingSegmentsRef.current.splice(0);
    const canvas = canvasRef.current;
    if (!canvas || queue.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    for (const segment of queue) {
      const radius = Math.max(10, (segment.brush / 100) * canvas.width);
      const { from, to } = segment;

      if (segment.mode === 'blur') {
        const blurred = blurredStrokeRef.current;
        if (!blurred) continue;
        const distance = Math.hypot(to.x - from.x, to.y - from.y);
        const steps = Math.max(1, Math.ceil(distance / Math.max(5, radius * 0.32)));
        for (let i = 0; i <= steps; i += 1) {
          const t = i / steps;
          const x = from.x + (to.x - from.x) * t;
          const y = from.y + (to.y - from.y) * t;
          ctx.save();
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, TAU);
          ctx.clip();
          // The pre-blurred snapshot is built once per stroke; each stamp only
          // clips and copies it, which keeps dragging smooth on phones.
          ctx.drawImage(blurred, 0, 0);
          ctx.restore();
        }
      } else {
        ctx.save();
        ctx.fillStyle = '#141414';
        ctx.strokeStyle = '#141414';
        ctx.lineWidth = radius * 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(from.x, from.y, radius, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(to.x, to.y, radius, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
  }, []);

  const flushNow = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    flushPending();
  }, [flushPending]);

  const scheduleFlush = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      flushPending();
    });
  }, [flushPending]);

  // Load and prepare each newly selected file.
  useEffect(() => {
    let cancelled = false;
    readyRef.current = false;
    drawingRef.current = false;
    activePointerRef.current = null;
    lastPointRef.current = null;
    pendingSegmentsRef.current = [];
    undoStackRef.current = [];
    blurredStrokeRef.current = null;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    setPhase('loading');
    setStats(null);
    setCanUndo(false);
    setHasEdits(false);
    onReadyChange('loading');

    (async () => {
      try {
        const base = await prepareBlurBase(file);
        if (cancelled) return;

        const canvas = canvasRef.current;
        if (!canvas) throw new Error('Canvas is unavailable.');
        canvas.width = base.width;
        canvas.height = base.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas is unavailable.');
        ctx.drawImage(base, 0, 0);

        baseCanvasRef.current = base;
        sizesRef.current = { width: base.width, height: base.height, originalBytes: file.size || 0 };
        if (!sizesRef.current.originalBytes) {
          // A Blob without a usable size is unusual, but keep the telemetry honest.
          sizesRef.current.originalBytes = 0;
        }

        // Size the output label from the unedited base, then refresh on export.
        const previewBlob = await exportCanvasJpeg(base, JPEG_QUALITY);
        if (cancelled) return;
        const nextStats = {
          ...compressionStats(sizesRef.current.originalBytes, previewBlob.size),
          width: base.width,
          height: base.height,
        };
        setStats(nextStats);
        readyRef.current = true;
        setPhase('ready');
        onReadyChange('ready');
      } catch {
        if (cancelled) return;
        readyRef.current = false;
        setPhase('error');
        onReadyChange('error');
      }
    })();

    return () => {
      cancelled = true;
      readyRef.current = false;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      pendingSegmentsRef.current = [];
      drawingRef.current = false;
      onReadyChange('idle');
    };
  }, [file, onReadyChange]);

  const exportPrepared = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || !readyRef.current) throw new Error('The image is not ready yet.');
    flushNow();
    const blob = await exportCanvasJpeg(canvas, JPEG_QUALITY);
    const { width, height, originalBytes } = sizesRef.current;
    const nextStats = { ...compressionStats(originalBytes, blob.size), width, height };
    setStats(nextStats);
    return { blob, ...nextStats };
  }, [flushNow]);

  useImperativeHandle(ref, () => ({ exportPrepared }), [exportPrepared]);

  const pushUndoSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    undoStackRef.current.push(cloneCanvas(canvas));
    if (undoStackRef.current.length > MAX_UNDO) undoStackRef.current.shift();
    setCanUndo(true);
    setHasEdits(true);
  };

  const buildBlurredStroke = (brush) => {
    const canvas = canvasRef.current;
    const blurred = document.createElement('canvas');
    blurred.width = canvas.width;
    blurred.height = canvas.height;
    const bctx = blurred.getContext('2d');
    const radius = Math.max(10, (brush / 100) * canvas.width);
    const blurPx = clamp(radius * 0.42, 8, 48);
    // White underlay avoids transparent fringes at page edges after blurring.
    bctx.fillStyle = '#ffffff';
    bctx.fillRect(0, 0, blurred.width, blurred.height);
    bctx.filter = `blur(${blurPx}px)`;
    bctx.drawImage(canvas, 0, 0);
    bctx.filter = 'none';
    blurredStrokeRef.current = blurred;
  };

  const pointFromEvent = (event) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: clamp(((event.clientX - rect.left) / rect.width) * canvas.width, 0, canvas.width),
      y: clamp(((event.clientY - rect.top) / rect.height) * canvas.height, 0, canvas.height),
    };
  };

  const handlePointerDown = (event) => {
    if (disabled || !readyRef.current || drawingRef.current) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (event.isPrimary === false) return;
    event.preventDefault();

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is a nice-to-have; drawing still works without it.
    }

    activePointerRef.current = event.pointerId;
    drawingRef.current = true;
    const point = pointFromEvent(event);
    lastPointRef.current = point;
    pushUndoSnapshot();

    strokeModeRef.current = modeRef.current;
    strokeBrushRef.current = brushRef.current;
    if (strokeModeRef.current === 'blur') buildBlurredStroke(strokeBrushRef.current);

    pendingSegmentsRef.current.push({
      from: point,
      to: point,
      mode: strokeModeRef.current,
      brush: strokeBrushRef.current,
    });
    scheduleFlush();
  };

  const handlePointerMove = (event) => {
    if (!drawingRef.current || event.pointerId !== activePointerRef.current) return;
    event.preventDefault();
    const point = pointFromEvent(event);
    const from = lastPointRef.current || point;
    lastPointRef.current = point;
    pendingSegmentsRef.current.push({
      from,
      to: point,
      mode: strokeModeRef.current,
      brush: strokeBrushRef.current,
    });
    scheduleFlush();
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    flushNow();
    drawingRef.current = false;
    activePointerRef.current = null;
    lastPointRef.current = null;
  };

  const handlePointerUp = (event) => {
    if (event.pointerId !== activePointerRef.current) return;
    finishStroke();
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Already released (for example after pointercancel).
    }
  };

  const handlePointerCancel = (event) => {
    if (event.pointerId !== activePointerRef.current) return;
    finishStroke();
  };

  const handleUndo = () => {
    if (disabled || drawingRef.current) return;
    const previous = undoStackRef.current.pop();
    const canvas = canvasRef.current;
    if (!previous || !canvas) return;
    flushNow();
    canvas.getContext('2d').drawImage(previous, 0, 0);
    setCanUndo(undoStackRef.current.length > 0);
    if (undoStackRef.current.length === 0) setHasEdits(false);
  };

  const handleReset = () => {
    if (disabled || drawingRef.current || !baseCanvasRef.current) return;
    flushNow();
    const canvas = canvasRef.current;
    canvas.getContext('2d').drawImage(baseCanvasRef.current, 0, 0);
    undoStackRef.current = [];
    blurredStrokeRef.current = null;
    setCanUndo(false);
    setHasEdits(false);
  };

  const controlsDisabled = disabled || phase !== 'ready';
  const saved = stats?.savedPercent;
  const markerSize = 10 + brushPct * 1.5;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label={copy.modeLabel}
          className="flex min-w-0 flex-1 overflow-hidden rounded-xl border-2 border-ink bg-paper"
        >
          <button
            type="button"
            aria-pressed={mode === 'blur'}
            disabled={controlsDisabled}
            onClick={() => setMode('blur')}
            className={`flex min-h-11 flex-1 items-center justify-center gap-2 px-3 text-sm font-bold transition-colors disabled:opacity-50 ${
              mode === 'blur' ? 'bg-ink text-cream' : 'bg-paper text-ink hover:bg-highlighter/50'
            }`}
          >
            <Brush size={17} aria-hidden="true" />
            {copy.blur}
          </button>
          <button
            type="button"
            aria-pressed={mode === 'black'}
            disabled={controlsDisabled}
            onClick={() => setMode('black')}
            className={`flex min-h-11 flex-1 items-center justify-center gap-2 border-l-2 border-ink px-3 text-sm font-bold transition-colors disabled:opacity-50 ${
              mode === 'black' ? 'bg-ink text-cream' : 'bg-paper text-ink hover:bg-highlighter/50'
            }`}
          >
            <Square size={15} fill="currentColor" aria-hidden="true" />
            {copy.blackout}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex min-h-11 min-w-[150px] flex-1 items-center gap-2 rounded-xl border-2 border-ink bg-paper px-3">
          <span className="shrink-0 text-xs font-bold text-ink/70">{copy.sizeLabel}</span>
          <input
            type="range"
            min={MIN_BRUSH}
            max={MAX_BRUSH}
            step={1}
            value={brushPct}
            disabled={controlsDisabled}
            onChange={(event) => setBrushPct(Number(event.target.value))}
            aria-label={copy.sizeLabel}
            aria-valuetext={`${brushPct}%`}
            className="h-11 min-w-0 flex-1 cursor-pointer accent-crimson disabled:cursor-not-allowed disabled:opacity-50"
          />
          <span
            aria-hidden="true"
            className="shrink-0 rounded-full border-2 border-ink bg-crimson"
            style={{ width: `${markerSize}px`, height: `${markerSize}px` }}
          />
        </label>

        <button
          type="button"
          onClick={handleUndo}
          disabled={controlsDisabled || !canUndo}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 border-ink bg-cream px-3 text-sm font-bold shadow-hard-sm transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40 disabled:active:translate-x-0 disabled:active:translate-y-0 disabled:active:shadow-hard-sm"
        >
          <Undo2 size={16} aria-hidden="true" />
          {copy.undo}
        </button>
        <button
          type="button"
          onClick={handleReset}
          disabled={controlsDisabled || !hasEdits}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 border-ink bg-cream px-3 text-sm font-bold shadow-hard-sm transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40 disabled:active:translate-x-0 disabled:active:translate-y-0 disabled:active:shadow-hard-sm"
        >
          <RotateCcw size={15} aria-hidden="true" />
          {copy.reset}
        </button>
      </div>

      <div className="relative overflow-hidden rounded-xl border-2 border-ink bg-paper">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={copy.canvasAria}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onLostPointerCapture={finishStroke}
          onContextMenu={(event) => event.preventDefault()}
          className={`h-auto w-full touch-none select-none ${
            phase === 'ready' ? 'block cursor-crosshair' : 'hidden'
          }`}
        />

        {phase === 'loading' && (
          <div className="flex min-h-[250px] flex-col items-center justify-center gap-3 p-6 text-center" role="status">
            <LoaderCircle size={30} className="animate-spin text-cobalt" aria-hidden="true" />
            <p className="text-sm font-bold text-ink/75">{copy.loading}</p>
          </div>
        )}

        {phase === 'error' && (
          <div className="flex min-h-[250px] flex-col items-center justify-center gap-2 p-6 text-center" role="alert">
            <span className="grid h-12 w-12 place-items-center rounded-xl border-2 border-ink bg-crimson text-ink">
              <AlertTriangle size={24} aria-hidden="true" />
            </span>
            <p className="mt-1 font-display text-base font-bold">{copy.loadError}</p>
            <p className="max-w-[34ch] text-sm text-ink/65">{copy.loadErrorHint}</p>
          </div>
        )}

        {phase === 'ready' && (
          <div className="pointer-events-none absolute left-2 top-2 rounded-lg border-2 border-ink bg-cream/95 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wide shadow-hard-sm">
            {copy.hint}
          </div>
        )}
      </div>

      {stats && phase === 'ready' && (
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] font-medium">
          <span className="rounded-full border-2 border-ink bg-paper px-2.5 py-1">
            {copy.sourceLabel}: {formatBytes(stats.originalBytes)}
          </span>
          <span aria-hidden="true" className="text-ink/50">→</span>
          <span className="rounded-full border-2 border-ink bg-cream px-2.5 py-1">
            {copy.outputLabel}: {formatBytes(stats.compressedBytes)}
          </span>
          <span className="rounded-full border-2 border-ink bg-highlighter px-2.5 py-1 font-bold">
            {copy.savedLabel}: {saved === null ? '—' : `${saved}%`}
          </span>
          <span className="rounded-full border-2 border-ink bg-paper px-2.5 py-1">
            {stats.width}×{stats.height}px
          </span>
        </div>
      )}

      <p className="flex items-start gap-2 text-xs leading-relaxed text-ink/65">
        <LockKeyhole size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>{copy.privacyNote}</span>
      </p>
    </div>
  );
});

export default PiiBlurCanvas;
