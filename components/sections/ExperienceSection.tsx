'use client';

import { useLayoutEffect, useRef } from 'react';
import {
  ArrowUpRight,
  Award,
  BadgeCheck,
  BookOpen,
  BriefcaseBusiness,
  GraduationCap,
  Mic2,
  type LucideIcon,
} from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { experienceMilestones, type ExperienceIcon } from '@/data/experience';
import {
  chapterRefreshPriority,
  chapters,
  setChapterScroll,
  registerChapterLifecycle,
} from '@/lib/chapters';
import { SectionHeading } from './SectionHeading';

gsap.registerPlugin(ScrollTrigger);

const experienceChapter = chapters.find(({ id }) => id === 'experience');
if (!experienceChapter) throw new Error('The Experience chapter is missing from the chapter registry.');
const experienceChapterIndex = chapters.findIndex(({ id }) => id === 'experience');

const iconByType: Record<ExperienceIcon, LucideIcon> = {
  education: GraduationCap,
  leadership: Mic2,
  founder: BriefcaseBusiness,
  award: Award,
  workshop: BookOpen,
  certifications: BadgeCheck,
};

const cardEffects = ['slide-own', 'scale', 'wipe', 'slide-opposite', 'slide-own', 'slide-opposite'] as const;

export function ExperienceSection({ quickView }: { quickView: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const counterStarted = useRef(false);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const track = section.querySelector<HTMLElement>('.experience-track');
    const fill = section.querySelector<HTMLElement>('.experience-line-fill');
    const milestones = Array.from(section.querySelectorAll<HTMLElement>('.experience-milestone'));
    const nodes = milestones.map((milestone) => milestone.querySelector<HTMLElement>('[data-experience-node]'));
    const cards = milestones.map((milestone) => milestone.querySelector<HTMLElement>('[data-experience-card]'));
    const rings = Array.from(section.querySelectorAll<HTMLElement>('[data-experience-pulse]'));
    const counter = section.querySelector<HTMLElement>('[data-team-count]');
    const experienceNodes = nodes.filter((node): node is HTMLElement => node !== null);
    const experienceCards = cards.filter((card): card is HTMLElement => card !== null);
    if (
      !track
      || !fill
      || !counter
      || experienceNodes.length !== milestones.length
      || experienceCards.length !== milestones.length
    ) return;
    const counterElement = counter.parentElement;
    if (!counterElement) return;
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const unregisterLifecycle = registerChapterLifecycle('experience', {
      enter: () => { section.dataset.chapterActive = 'true'; },
      exit: () => { delete section.dataset.chapterActive; },
    });
    let trackHeight = 0;
    let nodeY: number[] = [];
    let reach = 0;
    let reachedStates = experienceNodes.map(() => false);
    let storyMode = !quickView && !motionPreference.matches;
    let counterVisible = false;
    let counterTween: gsap.core.Tween | null = null;
    let pinTrigger: ScrollTrigger | null = null;
    let trackTrigger: ScrollTrigger | null = null;
    let chapterTrigger: ScrollTrigger | null = null;
    let pinMode: boolean | null = null;
    let refreshFrame: number | undefined;
    let active = true;

    const hiddenState = (index: number) => {
      const effect = cardEffects[index % cardEffects.length];
      const onLeft = index % 2 === 0;
      const ownSide = onLeft ? -48 : 48;
      const oppositeSide = -ownSide;
      return {
        x: effect === 'slide-own' ? ownSide : effect === 'slide-opposite' ? oppositeSide : 0,
        scale: effect === 'scale' ? 0.94 : 1,
        clipPath: effect === 'wipe' ? 'inset(0 100% 0 0)' : 'inset(0 0 0 0)',
        autoAlpha: 0,
      };
    };

    const setCardImmediately = (index: number, isReached: boolean) => {
      const card = experienceCards[index];
      gsap.killTweensOf(card);
      if (isReached) {
        gsap.set(card, { x: 0, y: 0, scale: 1, clipPath: 'inset(0 0 0 0)', autoAlpha: 1 });
      } else {
        gsap.set(card, hiddenState(index));
      }
    };

    const updateCounter = (isReached: boolean, animate: boolean) => {
      if (!isReached) {
        if (animate && counterVisible) {
          gsap.to(counterElement, {
            autoAlpha: 0,
            y: 8,
            duration: 0.3,
            ease: 'power3.inOut',
            overwrite: 'auto',
          });
        } else {
          gsap.set(counterElement, { autoAlpha: 0, y: 8 });
        }
        counterVisible = false;
        return;
      }

      if (!counterStarted.current) {
        counterStarted.current = true;
        const value = { current: 0 };
        counter.textContent = '0';
        counterTween = gsap.to(value, {
          current: 10,
          snap: { current: 1 },
          duration: 0.8,
          ease: 'expo.out',
          onUpdate: () => { counter.textContent = String(value.current); },
          onComplete: () => { counter.textContent = '10'; },
        });
      }

      if (animate && !counterVisible) {
        gsap.to(counterElement, {
          autoAlpha: 1,
          y: 0,
          duration: 0.6,
          ease: 'expo.out',
          overwrite: 'auto',
        });
      } else {
        gsap.set(counterElement, { autoAlpha: 1, y: 0 });
      }
      counterVisible = true;
    };

    const applyReach = (nextReach: number, animateLatest = true) => {
      if (trackHeight <= 0 || nodeY.length !== experienceNodes.length) return;
      const previousReach = reach;
      reach = gsap.utils.clamp(0, trackHeight, nextReach);
      fill.style.setProperty('--reach-progress', String(reach / trackHeight));

      const nextStates = nodeY.map((y) => reach >= y);
      const changed = nextStates
        .map((isReached, index) => isReached !== reachedStates[index] ? index : -1)
        .filter((index) => index >= 0);
      if (!changed.length) return;

      const movingForward = reach >= previousReach;
      const animatedIndex = animateLatest
        ? (movingForward ? Math.max(...changed) : Math.min(...changed))
        : -1;

      changed.forEach((index) => {
        const isReached = nextStates[index];
        const node = experienceNodes[index];
        const ring = rings[index];
        node.dataset.state = isReached ? 'reached' : 'unreached';
        milestones[index].dataset.state = isReached ? 'reached' : 'unreached';

        if (index === animatedIndex) {
          if (isReached && ring) {
            gsap.fromTo(ring, { scale: 0.45, autoAlpha: 0.9 }, {
              scale: 2.2,
              autoAlpha: 0,
              duration: 0.5,
              ease: 'expo.out',
              overwrite: 'auto',
            });
          }
          if (isReached) {
            gsap.fromTo(experienceCards[index], hiddenState(index), {
              x: 0,
              y: 0,
              scale: 1,
              clipPath: 'inset(0 0 0 0)',
              autoAlpha: 1,
              duration: 0.6,
              ease: 'expo.out',
              overwrite: 'auto',
            });
          } else {
            if (ring) {
              gsap.killTweensOf(ring);
              gsap.set(ring, { scale: 0.45, autoAlpha: 0 });
            }
            gsap.to(experienceCards[index], {
              ...hiddenState(index),
              duration: 0.3,
              ease: 'power3.inOut',
              overwrite: 'auto',
            });
          }
        } else {
          if (ring) {
            gsap.killTweensOf(ring);
            gsap.set(ring, { scale: 0.45, autoAlpha: 0 });
          }
          setCardImmediately(index, isReached);
        }
      });

      reachedStates = nextStates;
      const lastReached = nextStates[nextStates.length - 1] ?? false;
      const lastChanged = changed.includes(nextStates.length - 1);
      updateCounter(lastReached, lastChanged && animatedIndex === nextStates.length - 1);
    };

    const measureTrack = () => {
      const trackRect = track.getBoundingClientRect();
      trackHeight = trackRect.height;
      nodeY = experienceNodes.map((node) => {
        const rect = node.getBoundingClientRect();
        return rect.top + rect.height / 2 - trackRect.top;
      });
      if (storyMode && trackHeight > 0) {
        const progress = pinTrigger?.progress ?? 0;
        const lastNodeY = nodeY[nodeY.length - 1] ?? 0;
        const tail = Math.max(0, trackHeight - lastNodeY);
        const pinnedReach = gsap.utils.clamp(0, 1, (progress - 0.05) / 0.85) * (lastNodeY + tail);
        applyReach(pinMode ? pinnedReach : reach, true);
      }
    };

    const viewportReach = () => window.innerHeight * 0.6 - track.getBoundingClientRect().top;

    const setStaticTimeline = () => {
      storyMode = false;
      section.classList.remove('js-timeline');
      fill.style.setProperty('--reach-progress', '1');
      experienceCards.forEach((card) => gsap.set(card, { clearProps: 'all', autoAlpha: 1 }));
      experienceNodes.forEach((node) => { node.dataset.state = 'reached'; });
      milestones.forEach((milestone) => { milestone.dataset.state = 'reached'; });
      counter.textContent = '10';
      gsap.set(counterElement, { clearProps: 'all', autoAlpha: 1 });
      counterVisible = true;
    };

    const createChapterTrigger = () => {
      chapterTrigger = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom top',
        refreshPriority: chapterRefreshPriority('experience'),
        onUpdate: (self) => setChapterScroll(experienceChapterIndex, self.progress),
        onRefresh: (self) => {
          if (self.isActive) setChapterScroll(experienceChapterIndex, self.progress);
        },
        onLeave: () => setChapterScroll(experienceChapterIndex, 1),
        onLeaveBack: () => setChapterScroll(experienceChapterIndex - 1, 1),
      });
    };

    const createStoryTrigger = () => {
      const shouldPin = window.innerWidth >= 1024
        && window.innerHeight >= 760
        && section.scrollHeight <= window.innerHeight + 1;
      if (pinMode === shouldPin && (pinTrigger || trackTrigger)) return;

      pinTrigger?.kill(true);
      trackTrigger?.kill(true);
      chapterTrigger?.kill(true);
      pinTrigger = null;
      trackTrigger = null;
      chapterTrigger = null;
      pinMode = shouldPin;

      if (shouldPin) {
        pinTrigger = ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          end: () => `+=${(experienceMilestones.length + 1) * window.innerHeight * 0.55}`,
          pin: section,
          pinSpacing: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          refreshPriority: chapterRefreshPriority('experience'),
          onToggle: (self) => {
            if (self.isActive) section.dataset.chapterActive = 'true';
            else delete section.dataset.chapterActive;
          },
          onUpdate: (self) => {
            if (self.isActive) setChapterScroll(experienceChapterIndex, self.progress);
            const lastNodeY = nodeY[nodeY.length - 1] ?? 0;
            const tail = Math.max(0, trackHeight - lastNodeY);
            const progress = gsap.utils.clamp(0, 1, (self.progress - 0.05) / 0.85);
            applyReach(progress * (lastNodeY + tail));
          },
          onRefresh: (self) => {
            measureTrack();
            if (self.isActive) setChapterScroll(experienceChapterIndex, self.progress);
            const lastNodeY = nodeY[nodeY.length - 1] ?? 0;
            const tail = Math.max(0, trackHeight - lastNodeY);
            const progress = gsap.utils.clamp(0, 1, (self.progress - 0.05) / 0.85);
            applyReach(progress * (lastNodeY + tail));
          },
          onLeave: () => setChapterScroll(experienceChapterIndex, 1),
          onLeaveBack: () => setChapterScroll(experienceChapterIndex - 1, 1),
        });
      } else {
        createChapterTrigger();
        trackTrigger = ScrollTrigger.create({
          trigger: track,
          start: 'top bottom',
          end: 'bottom top',
          refreshPriority: chapterRefreshPriority('experience') - 0.5,
          onUpdate: () => applyReach(viewportReach()),
          onRefresh: () => {
            measureTrack();
            applyReach(viewportReach());
          },
          onLeave: () => applyReach(viewportReach()),
          onLeaveBack: () => applyReach(viewportReach()),
        });
      }
      ScrollTrigger.refresh();
    };

    const scheduleRefresh = () => {
      if (!active) return;
      if (refreshFrame !== undefined) cancelAnimationFrame(refreshFrame);
      refreshFrame = requestAnimationFrame(() => {
        refreshFrame = undefined;
        if (quickView || motionPreference.matches) {
          measureTrack();
          return;
        }
        createStoryTrigger();
        measureTrack();
        ScrollTrigger.refresh();
      });
    };

    const handleMotionChange = () => {
      if (quickView) return;
      if (motionPreference.matches) {
        pinTrigger?.kill(true);
        trackTrigger?.kill(true);
        chapterTrigger?.kill(true);
        pinTrigger = null;
        trackTrigger = null;
        chapterTrigger = null;
        pinMode = null;
        setStaticTimeline();
        createChapterTrigger();
      } else {
        storyMode = true;
        fill.style.setProperty('--reach-progress', '0');
        reachedStates = experienceNodes.map(() => false);
        experienceNodes.forEach((node) => { node.dataset.state = 'unreached'; });
        milestones.forEach((milestone) => { milestone.dataset.state = 'unreached'; });
        section.classList.add('js-timeline');
        experienceCards.forEach((_, index) => setCardImmediately(index, false));
        gsap.set(counterElement, { autoAlpha: 0, y: 8 });
        counter.textContent = counterStarted.current ? '10' : '0';
        counterVisible = false;
        createStoryTrigger();
      }
    };

    const resizeObserver = new ResizeObserver(scheduleRefresh);
    resizeObserver.observe(track);
    section.querySelectorAll<HTMLElement>('.experience-list, .experience-node, .experience-card')
      .forEach((element) => resizeObserver.observe(element));
    const images = Array.from(section.querySelectorAll<HTMLImageElement>('img'));
    images.forEach((image) => image.addEventListener('load', scheduleRefresh));
    window.addEventListener('resize', scheduleRefresh);
    motionPreference.addEventListener('change', handleMotionChange);
    document.fonts?.ready.then(scheduleRefresh);

    if (quickView || motionPreference.matches) {
      setStaticTimeline();
      createChapterTrigger();
    } else {
      section.classList.add('js-timeline');
      fill.style.setProperty('--reach-progress', '0');
      experienceNodes.forEach((node) => { node.dataset.state = 'unreached'; });
      milestones.forEach((milestone) => { milestone.dataset.state = 'unreached'; });
      experienceCards.forEach((_, index) => setCardImmediately(index, false));
      counter.textContent = '0';
      gsap.set(counterElement, { autoAlpha: 0, y: 8 });
      counterVisible = false;
      createStoryTrigger();
    }

    scheduleRefresh();

    return () => {
      active = false;
      if (refreshFrame !== undefined) cancelAnimationFrame(refreshFrame);
      resizeObserver.disconnect();
      images.forEach((image) => image.removeEventListener('load', scheduleRefresh));
      window.removeEventListener('resize', scheduleRefresh);
      motionPreference.removeEventListener('change', handleMotionChange);
      pinTrigger?.kill(true);
      trackTrigger?.kill(true);
      chapterTrigger?.kill(true);
      counterTween?.kill();
      gsap.killTweensOf([...experienceCards, ...rings, counterElement]);
      experienceNodes.forEach((node, index) => {
        delete node.dataset.state;
        delete milestones[index].dataset.state;
      });
      section.classList.remove('js-timeline');
      unregisterLifecycle();
      delete section.dataset.chapterActive;
    };
  }, [quickView]);

  return (
    <section
      id="experience"
      ref={sectionRef}
      className="content-section experience-section"
      data-quick-view={quickView ? 'true' : 'false'}
    >
      <span className="experience-planet" aria-hidden="true">
        <span className="experience-planet-atmosphere" />
      </span>
      <SectionHeading
        chapterId="experience"
        eyebrow="LIFE BEGINS"
        title="Building with people."
        description="Learning, leading, and creating alongside others."
      />
      <div className="experience-track">
        <div className="experience-line" aria-hidden="true">
          <span className="experience-line-fill" />
        </div>
        <ol className="experience-list" aria-label="Experience and achievements">
          {experienceMilestones.map((milestone, index) => {
            const Icon = iconByType[milestone.icon];
            return (
              <li className="experience-milestone" data-state="reached" key={`${milestone.title}-${milestone.org}`}>
                <span className="experience-node" data-state="reached" data-experience-node aria-hidden="true">
                  <span className="experience-node-pulse" data-experience-pulse />
                  <span className="experience-node-core" />
                </span>
                <article
                  className="experience-card"
                  data-effect={cardEffects[index % cardEffects.length]}
                  data-experience-card
                >
                  <div className="experience-card-heading">
                    <span className="experience-card-icon"><Icon size={16} aria-hidden="true" /></span>
                    <div className="experience-card-titles">
                      <h3>{milestone.title}</h3>
                      <p className="experience-card-org">{milestone.org}</p>
                    </div>
                    <time className="experience-date">{milestone.date}</time>
                  </div>
                  <div className="experience-card-summary">
                    <p className="experience-card-description">{milestone.description}</p>
                    {milestone.link && (
                      <a
                        className="experience-card-link"
                        href={milestone.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`View ${milestone.title} credentials`}
                      >
                        Credentials <ArrowUpRight size={13} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      </div>
      <p className="experience-counter">
        <span className="sr-only">Team members led: 10+.</span>
        <span aria-hidden="true">Team members led: <span data-team-count>10</span>+</span>
      </p>
    </section>
  );
}
