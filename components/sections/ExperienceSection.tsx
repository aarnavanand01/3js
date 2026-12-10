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

const experienceChapter = chapters.find(({ id }) => id === 'experience');
if (!experienceChapter) throw new Error('The Experience chapter is missing from the chapter registry.');
const experienceScrollLength = experienceChapter.scrollLength;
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
    const planet = section.querySelector<HTMLElement>('.experience-planet');
    const atmosphere = section.querySelector<HTMLElement>('.experience-planet-atmosphere');
    const counter = section.querySelector<HTMLElement>('[data-team-count]');
    const unregisterLifecycle = registerChapterLifecycle('experience', {
      enter: () => { section.dataset.chapterActive = 'true'; },
      exit: () => { delete section.dataset.chapterActive; },
    });
    const media = gsap.matchMedia();
    const pathLength = line.getTotalLength();
    const createChapterProgressTrigger = () => {
      const chapterTrigger = ScrollTrigger.create({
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
      return () => chapterTrigger.kill();
    };
    let counterStarted = false;

    gsap.set(line, { strokeDasharray: pathLength, strokeDashoffset: pathLength });

    const showStaticTimeline = () => {
      gsap.set(line, { strokeDashoffset: 0 });
      gsap.set(cards, { clearProps: 'all', autoAlpha: 1 });
      gsap.set(planet, { scale: 1.04, autoAlpha: 0.38 });
      gsap.set(atmosphere, { scale: 1.05, opacity: 0.52 });
      if (counter) counter.textContent = '10';
    };

    media.add('(prefers-reduced-motion: no-preference)', () => {
      if (quickView) {
        showStaticTimeline();
        return createChapterProgressTrigger();
      }

      const pulsedNodes = new Set<number>();
      let counterTween: gsap.core.Tween | null = null;
      const startCounter = () => {
        if (!counter || counterStarted) return;
        counterStarted = true;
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
      };

      cards.forEach((card, index) => {
        gsap.set(card, entrances[index]);
      });

      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${window.innerHeight * experienceScrollLength / 100}`,
          pin: section,
          pinSpacing: true,
          scrub: 0.7,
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
            experienceMilestones.forEach((_, index) => {
              const threshold = (index + 0.4) / experienceMilestones.length;
              if (self.progress < threshold || pulsedNodes.has(index)) return;
              pulsedNodes.add(index);
              const ring = rings[index];
              if (ring) {
                gsap.fromTo(ring, {
                  scale: 0.45,
                  autoAlpha: 0.9,
                }, {
                  scale: 2.2,
                  autoAlpha: 0,
                  duration: 0.5,
                  ease: 'expo.out',
                });
              }
            });
            if (self.progress >= 1) startCounter();
          },
          onLeave: () => setChapterScroll(experienceChapterIndex, 1),
          onLeaveBack: () => setChapterScroll(experienceChapterIndex - 1, 1),
        },
      });

      timeline.to(line, { strokeDashoffset: 0, duration: 1, ease: 'power3.inOut' }, 0);
      if (planet) {
        timeline.fromTo(planet, { scale: 0.96, autoAlpha: 0.24 }, {
          scale: 1.04,
          autoAlpha: 0.4,
          duration: 1,
          ease: 'expo.out',
        }, 0);
      }
      if (atmosphere) {
        timeline.fromTo(atmosphere, { scale: 0.92, opacity: 0.28 }, {
          scale: 1.06,
          opacity: 0.56,
          duration: 1,
          ease: 'expo.out',
        }, 0);
      }

      cards.forEach((card, index) => {
        const position = (index + 0.4) / cards.length;
        timeline.fromTo(card, entrances[index], {
          x: 0,
          y: 0,
          scale: 1,
          rotateY: 0,
          clipPath: 'inset(0 0 0% 0)',
          autoAlpha: 1,
          duration: 0.09,
          ease: 'expo.out',
        }, position);
      });

      return () => {
        counterTween?.kill();
        timeline.scrollTrigger?.kill();
        timeline.kill();
        gsap.killTweensOf(rings);
      };
    });

    media.add('(prefers-reduced-motion: reduce)', () => {
      showStaticTimeline();
      const cleanupChapterProgress = createChapterProgressTrigger();
      if (quickView) return cleanupChapterProgress;

      const fadeIn = gsap.fromTo(cards, { autoAlpha: 0 }, {
        autoAlpha: 1,
        duration: 0.35,
        stagger: 0.07,
        ease: 'expo.out',
        scrollTrigger: {
          trigger: section,
          start: 'top 68%',
          once: true,
        },
      });
      return () => {
        cleanupChapterProgress();
        fadeIn.scrollTrigger?.kill();
        fadeIn.kill();
      };
    });

    return () => {
      media.revert();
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
        eyebrow="05 — LIFE BEGINS"
        title="Building with people."
        description="Learning, leading, and creating alongside others."
      />
      <div className="experience-track">
        <svg className="experience-line" viewBox="0 0 1 1000" preserveAspectRatio="none" aria-hidden="true">
          <path ref={lineRef} d="M 0.5 0 L 0.5 1000" />
        </svg>
        <ol className="experience-list" aria-label="Experience and achievements">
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
