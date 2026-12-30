'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

/* ---------------------------------------------------------------------------
   1. EdgeGlow — Pointer-tracking champagne-gold hairline & ambient rim glow
   --------------------------------------------------------------------------- */
type EdgeGlowProps = {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
  as?: 'div' | 'section' | 'article';
};

export function EdgeGlow({ children, className = '', style, as: Tag = 'div' }: EdgeGlowProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  const handleMove = (event: React.PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);
    el.style.setProperty('--glow-opacity', '1');
  };

  const handleLeave = () => {
    ref.current?.style.setProperty('--glow-opacity', '0');
  };

  return (
    <Tag
      ref={ref as React.RefObject<never>}
      className={`edge-glow ${className}`}
      style={style}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      {children}
    </Tag>
  );
}

/* ---------------------------------------------------------------------------
   2. ArcPathHalo — Delicate SVG orbital arc path with traveling gold light bead
   --------------------------------------------------------------------------- */
export function ArcPathHalo({ active = false, size = 112 }: { active?: boolean; size?: number }) {
  const pathId = useId();
  return (
    <svg
      className={`arc-halo${active ? ' is-active' : ''}`}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
    >
      <path
        id={pathId}
        d="M 10 60 A 50 50 0 1 1 110 60 A 50 50 0 1 1 10 60"
        stroke="currentColor"
        strokeOpacity="0.4"
        strokeWidth="1.2"
        strokeDasharray="3 5"
      />
      <path
        className="arc-halo-progress"
        d="M 60 4 A 56 56 0 0 1 116 60"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.92"
      />
      <circle className="arc-halo-bead" r="3.4" fill="currentColor">
        <animateMotion
          dur={active ? '4.5s' : '11s'}
          repeatCount="indefinite"
          rotate="auto"
        >
          <mpath href={`#${pathId}`} />
        </animateMotion>
      </circle>
    </svg>
  );
}

/* ---------------------------------------------------------------------------
   3. IconSwap — Smooth overlapping dual-slot rotate/scale/blur icon transition
   --------------------------------------------------------------------------- */
export function IconSwap({
  active,
  whenTrue,
  whenFalse,
  size = 18,
}: {
  active: boolean;
  whenTrue: ReactNode;
  whenFalse: ReactNode;
  size?: number;
}) {
  return (
    <span className="icon-swap" style={{ width: size, height: size }} aria-hidden="true">
      <span className={`icon-swap-slot${active ? ' is-shown' : ' is-hidden'}`}>{whenTrue}</span>
      <span className={`icon-swap-slot${active ? ' is-hidden' : ' is-shown'}`}>{whenFalse}</span>
    </span>
  );
}

/* ---------------------------------------------------------------------------
   4. TextMorph — Crisp vertical slide + soft blur morph on dynamic label change
   --------------------------------------------------------------------------- */
export function TextMorph({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  return (
    <span className={`text-morph ${className}`}>
      <span key={text} className="text-morph-inner">
        {text}
      </span>
    </span>
  );
}

/* ---------------------------------------------------------------------------
   5. Odometer — Rolling vertical digit drum with spring easing & tabular width
   --------------------------------------------------------------------------- */
const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function Odometer({
  value,
  suffix = '',
  className = '',
}: {
  value: string | number;
  suffix?: string;
  className?: string;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const chars = String(value).split('');

  return (
    <span className={`odometer tabular ${className}`} aria-label={`${value}${suffix}`}>
      {chars.map((char, index) => {
        if (char >= '0' && char <= '9') {
          const digit = Number(char);
          const translate = mounted ? digit : 0;
          return (
            <span key={`d-${index}`} className="odometer-col" aria-hidden="true">
              <span
                className="odometer-reel"
                style={{ transform: `translate3d(0, ${-translate * 10}%, 0)` }}
              >
                {DIGITS.map(d => (
                  <span key={d} className="odometer-digit">{d}</span>
                ))}
              </span>
            </span>
          );
        }
        return (
          <span key={`s-${index}-${char}`} className="odometer-sep" aria-hidden="true">
            {char}
          </span>
        );
      })}
      {suffix && (
        <span className="odometer-sep" aria-hidden="true">
          {suffix}
        </span>
      )}
    </span>
  );
}

/* ---------------------------------------------------------------------------
   6. RingCheckbox — Circular hairline ring morphing to filled gold checkbox
   --------------------------------------------------------------------------- */
export function RingCheckbox({
  id,
  checked,
  onChange,
  label,
  description,
  className = '',
}: {
  id?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  label: ReactNode;
  description?: string;
  className?: string;
}) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <label htmlFor={inputId} className={`ring-check ${className}`}>
      <input
        id={inputId}
        type="checkbox"
        className="sr-only ring-check-input"
        checked={checked}
        onChange={event => onChange(event.target.checked)}
      />
      <span className={`ring-check-control${checked ? ' is-checked' : ''}`} aria-hidden="true">
        <svg viewBox="0 0 24 24" className="ring-check-svg" fill="none">
          <circle cx="12" cy="12" r="10" className="ring-check-circle" />
          <path d="M7.5 12.5 10.6 15.6 16.8 9" className="ring-check-mark" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="ring-check-text">
        <span className="ring-check-label">{label}</span>
        {description && <small className="ring-check-desc">{description}</small>}
      </span>
    </label>
  );
}
