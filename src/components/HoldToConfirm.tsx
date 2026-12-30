'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

type HoldToConfirmProps = {
  label: string;
  holdingLabel?: string;
  durationMs?: number;
  className?: string;
  disabled?: boolean;
  onConfirm: () => void;
};

export default function HoldToConfirm({
  label,
  holdingLabel = 'Keep holding…',
  durationMs = 1100,
  className = 'btn btn-danger btn-sm',
  disabled = false,
  onConfirm,
}: HoldToConfirmProps) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef(0);

  const stop = () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setHolding(false);
    setProgress(0);
  };

  useEffect(() => () => stop(), []);

  const start = () => {
    if (disabled) return;
    setHolding(true);
    startRef.current = performance.now();
    const tick = (now: number) => {
      const pct = Math.min(1, (now - startRef.current) / durationMs);
      setProgress(pct);
      if (pct >= 1) {
        stop();
        onConfirm();
      } else {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  return (
    <button
      type="button"
      disabled={disabled}
      className={`hold-btn ${className}`}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={event => {
        if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
          event.preventDefault();
          start();
        }
      }}
      onKeyUp={event => {
        if (event.key === ' ' || event.key === 'Enter') stop();
      }}
      aria-label={`${label} (hold to confirm)`}
    >
      <span className="hold-btn-fill" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
      <span className="hold-btn-label">{holding ? holdingLabel : label}</span>
    </button>
  );
}

export function BrandLogoMark({ size = 18 }: { size?: number }): ReactNode {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 20V11a7 7 0 0 1 14 0v9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M12 7v13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M8.5 11.5h7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M3.5 20h17" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
