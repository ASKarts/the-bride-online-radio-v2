import type { Metadata } from 'next';
import { Suspense } from 'react';
import BibleReader from '@/components/BibleReader';

export const metadata: Metadata = {
  title: 'The Bible',
  description: 'Read, search, and bookmark the complete 66-book Protestant Bible.',
};

export default function BiblePage() {
  return (
    <div className="app-container page-band">
      <Suspense fallback={<div className="skeleton" style={{ height: 420, borderRadius: 20 }} />}>
        <BibleReader />
      </Suspense>
    </div>
  );
}
