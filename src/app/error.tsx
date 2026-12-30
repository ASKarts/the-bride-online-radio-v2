'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { RotateCw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Application error boundary:', error);
  }, [error]);

  return (
    <div className="app-container page-band" style={{ minHeight: '60vh', display: 'grid', alignContent: 'center', justifyItems: 'start', gap: 18 }}>
      <span className="eyebrow">
        <span className="eyebrow-rule" /> Interrupted
      </span>
      <h1 className="page-title">
        Something unexpected <em>occurred.</em>
      </h1>
      <p className="lead">
        We could not finish loading this view. Your live audio stream remains safe to restart anytime.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
        <button type="button" className="btn btn-primary" onClick={reset}>
          <RotateCw size={15} /> Try again
        </button>
        <Link href="/" className="btn btn-secondary">
          Return home
        </Link>
      </div>
    </div>
  );
}
