import Link from 'next/link';
import { ArrowLeft, Radio } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="app-container page-band" style={{ minHeight: '60vh', display: 'grid', alignContent: 'center', justifyItems: 'start', gap: 18 }}>
      <span className="eyebrow">
        <span className="eyebrow-rule" /> 404 · Page not found
      </span>
      <h1 className="page-title">
        This room could not be <em>found.</em>
      </h1>
      <p className="lead">
        The link you followed may have moved or been updated. Return to the sanctuary or tune directly into In His Presence.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
        <Link href="/" className="btn btn-primary">
          <ArrowLeft size={16} /> Return home
        </Link>
        <Link href="/listen" className="btn btn-secondary">
          <Radio size={16} /> Listen live
        </Link>
      </div>
    </div>
  );
}
