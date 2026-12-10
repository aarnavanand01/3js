'use client';

import { useEffect, useSyncExternalStore } from 'react';
import {
  chapterToTimelineProgress,
  chapters,
  getChapterScrollSnapshot,
  subscribeToChapterScroll,
} from '@/lib/chapters';

export function ChapterHud() {
  const { chapterIndex, chapterProgress } = useSyncExternalStore(
    subscribeToChapterScroll,
    getChapterScrollSnapshot,
    getChapterScrollSnapshot,
  );
  const currentChapter = chapters[chapterIndex] ?? chapters[0];

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--journey-progress',
      String(chapterToTimelineProgress(chapterIndex, chapterProgress)),
    );
  }, [chapterIndex, chapterProgress]);

  return (
    <aside className="scroll-hud chapter-hud" aria-label="Chapter progress">
      <span className="scroll-hud-count">0{chapterIndex + 1} / 0{chapters.length}</span>
      <span className="scroll-hud-name" aria-live="polite">{currentChapter.title}</span>
      <span className="scroll-hud-track" aria-hidden="true"><span /></span>
    </aside>
  );
}
