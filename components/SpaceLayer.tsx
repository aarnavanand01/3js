'use client';

import { SpaceCanvas } from '@/components/three/SpaceCanvas';
import { ChapterTimeline } from '@/components/ChapterTimeline';

export default function SpaceLayer() {
  return (
    <>
      <SpaceCanvas />
      <ChapterTimeline />
    </>
  );
}
