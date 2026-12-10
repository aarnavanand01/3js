export type Chapter = {
  id: string;
  title: string;
  scrollLength: number;
  targetId: string;
  enter: () => void;
  exit: () => void;
};

export type ChapterLifecycle = {
  enter?: () => void;
  exit?: () => void;
};

export const chapterScrollState = {
  about: { active: false, progress: 0 },
  skills: { active: false, progress: 0 },
  contact: { active: false, progress: 0 },
};

export type ChapterScrollSnapshot = {
  chapterIndex: number;
  chapterProgress: number;
};

let chapterScrollSnapshot: ChapterScrollSnapshot = { chapterIndex: 0, chapterProgress: 0 };
const chapterScrollListeners = new Set<() => void>();

export function getChapterScrollSnapshot() {
  return chapterScrollSnapshot;
}

export function subscribeToChapterScroll(listener: () => void) {
  chapterScrollListeners.add(listener);
  return () => chapterScrollListeners.delete(listener);
}

export function setChapterScroll(chapterIndex: number, chapterProgress: number) {
  const nextSnapshot = {
    chapterIndex: Math.max(0, Math.min(chapters.length - 1, chapterIndex)),
    chapterProgress: Math.max(0, Math.min(1, chapterProgress)),
  };
  if (
    chapterScrollSnapshot.chapterIndex === nextSnapshot.chapterIndex
    && chapterScrollSnapshot.chapterProgress === nextSnapshot.chapterProgress
  ) return;

  chapterScrollSnapshot = nextSnapshot;
  chapterScrollListeners.forEach((listener) => listener());
}

const chapterLifecycles = new Map<string, ChapterLifecycle>();

function invokeChapterLifecycle(id: string, action: keyof ChapterLifecycle) {
  chapterLifecycles.get(id)?.[action]?.();
}

export const chapters: Chapter[] = [
  { id: 'hero', title: 'Hero', scrollLength: 100, targetId: 'home', enter: () => invokeChapterLifecycle('hero', 'enter'), exit: () => invokeChapterLifecycle('hero', 'exit') },
  { id: 'about', title: 'About', scrollLength: 300, targetId: 'about', enter: () => invokeChapterLifecycle('about', 'enter'), exit: () => invokeChapterLifecycle('about', 'exit') },
  { id: 'skills', title: 'Skills', scrollLength: 300, targetId: 'skills', enter: () => invokeChapterLifecycle('skills', 'enter'), exit: () => invokeChapterLifecycle('skills', 'exit') },
  { id: 'projects', title: 'Projects', scrollLength: 500, targetId: 'projects', enter: () => {}, exit: () => {} },
  { id: 'experience', title: 'Experience', scrollLength: 300, targetId: 'experience', enter: () => invokeChapterLifecycle('experience', 'enter'), exit: () => invokeChapterLifecycle('experience', 'exit') },
  { id: 'contact', title: 'Contact', scrollLength: 150, targetId: 'contact', enter: () => invokeChapterLifecycle('contact', 'enter'), exit: () => invokeChapterLifecycle('contact', 'exit') },
];

export function registerChapterLifecycle(id: string, lifecycle: ChapterLifecycle) {
  if (!chapters.some((chapter) => chapter.id === id)) {
    throw new Error(`Cannot register lifecycle for unknown chapter "${id}".`);
  }

  chapterLifecycles.set(id, lifecycle);
  return () => {
    if (chapterLifecycles.get(id) === lifecycle) chapterLifecycles.delete(id);
  };
}

export const totalChapterScrollLength = chapters.reduce(
  (total, chapter) => total + chapter.scrollLength,
  0,
);

export function chapterRefreshPriority(id: string) {
  const index = chapters.findIndex((chapter) => chapter.id === id);
  if (index < 0) throw new Error(`Cannot find refresh priority for unknown chapter "${id}".`);
  return chapters.length - index;
}

export function chapterToTimelineProgress(chapterIndex: number, chapterProgress: number) {
  const index = Math.max(0, Math.min(chapters.length - 1, chapterIndex));
  const completedLength = chapters
    .slice(0, index)
    .reduce((total, chapter) => total + chapter.scrollLength, 0);
  const currentLength = chapters[index].scrollLength * Math.max(0, Math.min(1, chapterProgress));
  return totalChapterScrollLength > 0
    ? (completedLength + currentLength) / totalChapterScrollLength
    : 0;
}
