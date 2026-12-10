'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import {
  chapterToTimelineProgress,
  chapters,
  getChapterScrollSnapshot,
  subscribeToChapterScroll,
} from '@/lib/chapters';

export function ChapterTimeline() {
  useEffect(() => {
    const overlay = document.querySelector<HTMLElement>('.chapter-warp');
    if (!overlay) return;

    const master = gsap.timeline({ paused: true });
    let position = 0;
    chapters.forEach((chapter, index) => {
      if (index > 0) {
        master
          .fromTo(overlay, { opacity: 0 }, {
            opacity: 0.72,
            duration: 0.2,
            ease: 'power3.inOut',
          }, position)
          .to(overlay, { opacity: 0, duration: 0.2, ease: 'expo.out' }, position + 0.2);
      }
      master.call(chapter.enter, [], position);
      master.to({}, { duration: chapter.scrollLength, ease: 'power3.inOut' }, position);
      position += chapter.scrollLength;
      master.call(chapter.exit, [], position);
    });

    let progressTween: gsap.core.Tween | null = null;
    const syncProgress = () => {
      const { chapterIndex, chapterProgress } = getChapterScrollSnapshot();
      progressTween?.kill();
      progressTween = gsap.to(master, {
        progress: chapterToTimelineProgress(chapterIndex, chapterProgress),
        duration: 0.6,
        ease: 'power3.out',
        overwrite: true,
      });
    };
    const unsubscribe = subscribeToChapterScroll(syncProgress);
    syncProgress();

    return () => {
      unsubscribe();
      progressTween?.kill();
      master.kill();
      gsap.killTweensOf(overlay);
      gsap.set(overlay, { clearProps: 'opacity' });
    };
  }, []);

  return <div className="chapter-warp" aria-hidden="true" />;
}
