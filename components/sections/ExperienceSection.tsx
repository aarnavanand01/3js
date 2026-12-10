'use client';

import { useEffect, useRef } from 'react';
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

const experienceChapterIndex = chapters.findIndex(({ id }) => id === 'experience');

const iconByType: Record<ExperienceIcon, LucideIcon> = {
  education: GraduationCap,
  leadership: Mic2,
  founder: BriefcaseBusiness,
  award: Award,
  workshop: BookOpen,
  certifications: BadgeCheck,
};

const entrances: gsap.TweenVars[] = [
  { x: -56, autoAlpha: 0 },
  { scale: 0.9, autoAlpha: 0 },
  { clipPath: 'inset(0 0 100% 0)', autoAlpha: 0 },
  { x: 56, autoAlpha: 0 },
  { y: 28, autoAlpha: 0 },
  { x: -20, y: -16, rotateY: -10, scale: 0.96, autoAlpha: 0 },
];

export function ExperienceSection({ quickView }: { quickView: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const lineRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const line = lineRef.current;
    if (!section || !line) return;

    const cards = Array.from(section.querySelectorAll<HTMLElement>('[data-experience-card]'));
    const rings = Array.from(section.querySelectorAll<HTMLElement>('[data-experience-pulse]'));
    const list = section.querySelector<HTMLOListElement>('.experience-list');
    const planet = section.querySelector<HTMLElement>('.experience-planet');
    const atmosphere = section.querySelector<HTMLElement>('.experience-planet-atmosphere');
    const counter = section.querySelector<HTMLElement>('[data-team-count]');
    if (!list) return;

    const unregisterLifecycle = registerChapterLifecycle('experience', {
      enter: () => { section.dataset.chapterActive = 'true'; },
      exit: () => { delete section.dataset.chapterActive; },
    });
    const pathLength = line.getTotalLength();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let counterStarted = false;
    let counterTween: gsap.core.Tween | null = null;

    gsap.set(line, { strokeDasharray: pathLength, strokeDashoffset: reducedMotion || quickView ? 0 : pathLength });
    gsap.set(cards, { autoAlpha: reducedMotion || quickView ? 1 : 0 });
    if (counter) counter.textContent = reducedMotion || quickView ? '10' : '0';

    const triggerConfig: ScrollTrigger.Vars = {
      trigger: section,
      start: 'top top',
      end: () => `+=${window.innerHeight + Math.max(0, list.scrollHeight - list.clientHeight)}`,
      pin: quickView ? false : section,
      pinSpacing: !quickView,
      scrub: quickView || reducedMotion ? false : 0.7,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      refreshPriority: chapterRefreshPriority('experience'),
      onToggle: (self) => {
        if (self.isActive) {
          section.dataset.chapterActive = 'true';
          setChapterScroll(experienceChapterIndex, self.progress);
        } else delete section.dataset.chapterActive;
      },
      onUpdate: (self) => {
        if (self.isActive) setChapterScroll(experienceChapterIndex, self.progress);
        if (!quickView) {
          const scrollDistance = Math.max(0, list.scrollHeight - list.clientHeight);
          const stageDistance = window.innerHeight + scrollDistance;
          const milestoneTravelDistance = Math.max(1, stageDistance - window.innerHeight * 0.1);
          list.scrollTop = scrollDistance * Math.min(1, self.progress * stageDistance / milestoneTravelDistance);
          const listProgress = scrollDistance > 0 ? list.scrollTop / scrollDistance : 1;
          gsap.set(line, { strokeDashoffset: pathLength * (1 - listProgress) });
        }
        if (quickView || reducedMotion) return;
        experienceMilestones.forEach((_, index) => {
          const threshold = (index + 0.55) / (experienceMilestones.length + 1);
          if (self.progress < threshold) return;
          const ring = rings[index];
          if (ring && !ring.dataset.pulsed) {
            ring.dataset.pulsed = 'true';
            gsap.fromTo(ring, { scale: 0.45, autoAlpha: 0.9 }, {
              scale: 2.2, autoAlpha: 0, duration: 0.5, ease: 'expo.out',
            });
          }
        });
        if (self.progress >= 0.9 && counter && !counterStarted) {
          counterStarted = true;
          const value = { current: 0 };
          counterTween = gsap.to(value, {
            current: 10,
            snap: { current: 1 },
            duration: 0.8,
            ease: 'expo.out',
            onUpdate: () => { counter.textContent = String(value.current); },
            onComplete: () => { counter.textContent = '10'; },
          });
        }
      },
      onLeave: () => setChapterScroll(experienceChapterIndex, 1),
      onLeaveBack: () => setChapterScroll(experienceChapterIndex - 1, 1),
    };
    let timeline: gsap.core.Timeline | null = null;
    let trigger: ScrollTrigger | null = null;

    if (!quickView && !reducedMotion) {
      const activeTimeline = gsap.timeline({ scrollTrigger: triggerConfig });
      timeline = activeTimeline;
      if (planet) activeTimeline.fromTo(planet, { scale: 0.96, autoAlpha: 0.24 }, {
        scale: 1.04, autoAlpha: 0.4, duration: 0.9, ease: 'expo.out',
      }, 0);
      if (atmosphere) activeTimeline.fromTo(atmosphere, { scale: 0.92, opacity: 0.28 }, {
        scale: 1.06, opacity: 0.56, duration: 0.9, ease: 'expo.out',
      }, 0);

      cards.forEach((card, index) => {
        const start = (index + 0.5) / (cards.length + 1);
        activeTimeline.fromTo(card, entrances[index % entrances.length], {
          x: 0,
          y: 0,
          scale: 1,
          rotateY: 0,
          clipPath: 'inset(0 0 0% 0)',
          autoAlpha: 1,
          duration: 0.08,
          ease: 'expo.out',
        }, start);
      });
      timeline.to({}, { duration: 0.1 });
    } else {
      trigger = ScrollTrigger.create(triggerConfig);
    }

    return () => {
      counterTween?.kill();
      trigger?.kill();
      timeline?.scrollTrigger?.kill();
      timeline?.kill();
      unregisterLifecycle();
      delete section.dataset.chapterActive;
      rings.forEach((ring) => { delete ring.dataset.pulsed; });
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
        eyebrow="05 — LIFE BEGINS"
        title="Building with people."
        description="Learning, leading, and creating alongside others."
      />
      <div className="experience-track">
        <svg className="experience-line" viewBox="0 0 1 1000" preserveAspectRatio="none" aria-hidden="true">
          <path ref={lineRef} d="M 0.5 0 L 0.5 1000" />
        </svg>
        <ol className="experience-list" aria-label="Experience and achievements" tabIndex={0}>
          {experienceMilestones.map((milestone) => {
            const Icon = iconByType[milestone.icon];
            return (
              <li className="experience-milestone" key={`${milestone.title}-${milestone.org}`}>
                <span className="experience-node" data-experience-node aria-hidden="true">
                  <span className="experience-node-pulse" data-experience-pulse />
                  <span className="experience-node-core" />
                </span>
                <article className="experience-card" data-experience-card>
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
        <span aria-hidden="true">Team members led: <span data-team-count>0</span>+</span>
      </p>
    </section>
  );
}
