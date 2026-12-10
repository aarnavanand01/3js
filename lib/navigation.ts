type SmoothScrollRuntime = {
  scrollTo: (target: HTMLElement | number, options?: { duration?: number }) => void;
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

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (targetId === 'contact') {
    const contactTriggerStart = target.getBoundingClientRect().top + window.scrollY;
    const navHeight = Number.parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--nav-h'),
    ) || document.querySelector<HTMLElement>('.site-header')?.getBoundingClientRect().height || 0;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const destination = Math.max(0, Math.min(contactTriggerStart - navHeight, maxScroll));
    if (smoothScrollRuntime) {
      smoothScrollRuntime.scrollTo(destination, { duration: reducedMotion ? 0 : 1.6 });
    } else {
      window.scrollTo({ top: destination, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
    return;
  }

  const pinnedTarget = target.closest<HTMLElement>('.pin-spacer') ?? target;

  if (smoothScrollRuntime) {
    smoothScrollRuntime.scrollTo(pinnedTarget);
    return;
  }

  pinnedTarget.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
}

export function scrollToTop() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (smoothScrollRuntime) {
    smoothScrollRuntime.scrollTo(0, { duration: reducedMotion ? 0 : 1.6 });
    return;
  }
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
}
