'use client';

import dynamic from 'next/dynamic';

const SpaceScene = dynamic(() => import('./SpaceScene'), {
  ssr: false,
  loading: () => <div aria-hidden="true" className="space-fallback" />,
});

export function SpaceCanvas() {
  return (
    <div className="space-canvas" aria-hidden="true">
      <div className="space-fallback" />
      <SpaceScene />
    </div>
  );
}
