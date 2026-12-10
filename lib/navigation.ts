type SmoothScrollRuntime = {
  scrollTo: (target: HTMLElement) => void;
  start: () => void;
  stop: () => void;
};

let smoothScrollRuntime: SmoothScrollRuntime | null = null;
let smoothScrollPaused = false;

export function registerSmoothScrollRuntime(runtime: SmoothScrollRuntime) {
  smoothScrollRuntime = runtime;
  if (smoothScrollPaused) runtime.stop();

  return () => {
    if (smoothScrollRuntime === runtime) smoothScrollRuntime = null;
  };
}

export function pauseSmoothScroll() {
  smoothScrollPaused = true;
  smoothScrollRuntime?.stop();
}

export function resumeSmoothScroll() {
  smoothScrollPaused = false;
  smoothScrollRuntime?.start();
}

export function scrollToSection(targetId: string) {
  const target = document.getElementById(targetId);
  if (!target) return;
  const pinnedTarget = target.closest<HTMLElement>('.pin-spacer') ?? target;

  if (smoothScrollRuntime) {
    smoothScrollRuntime.scrollTo(pinnedTarget);
    return;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  pinnedTarget.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
}
