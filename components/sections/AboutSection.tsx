'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Code2, Compass, Layers3 } from 'lucide-react';
import { portfolioStats } from '@/data/stats';
import {
  chapterRefreshPriority,
  chapterScrollState,
  chapters,
  setChapterScroll,
  registerChapterLifecycle,
} from '@/lib/chapters';
import { SectionHeading } from './SectionHeading';

gsap.registerPlugin(ScrollTrigger);

function getAboutChapterScrollLength() {
  const chapter = chapters.find(({ id }) => id === 'about');
  if (!chapter) throw new Error('The About chapter is missing from the chapter registry.');
  return chapter.scrollLength;
}

const aboutChapterScrollLength = getAboutChapterScrollLength();
const aboutChapterIndex = chapters.findIndex(({ id }) => id === 'about');

const focusAreas = [
  { icon: Code2, title: 'Full-stack systems', copy: 'Building dependable experiences across the stack.' },
  { icon: Layers3, title: 'Product engineering', copy: 'Taking ideas from a rough sketch to a useful product.' },
  { icon: Compass, title: 'Technical leadership', copy: 'Helping teams find direction and ship with purpose.' },
];

const storyBeats = [
  {
    title: 'Where it started',
    copy: 'Final-year B.Tech CSE student at SRMIST NCR, graduating 2027.',
    lines: ['Final-year B.Tech CSE student', 'at SRMIST NCR, graduating 2027.'],
  },
  {
    title: 'What drives me',
    copy: 'I lead people and ship products. Technical Lead at TEDx SRMIST, managing a team of 10+ engineers.',
    lines: ['I lead people and ship products.', 'Technical Lead at TEDx SRMIST,', 'managing a team of 10+ engineers.'],
  },
  {
    title: 'What I built',
    copy: 'Founder of Volant Technology Agency: government IT tenders, college event technology and a startup accelerator.',
    lines: ['Founder of Volant Technology Agency:', 'government IT tenders, college event', 'technology and a startup accelerator.'],
  },
];

const stats = [
  { label: 'Projects built', value: portfolioStats.projectsBuilt },
  { label: 'Certifications', value: portfolioStats.certifications },
  { label: 'Years coding', value: portfolioStats.yearsCoding },
];

export function AboutSection({ quickView }: { quickView: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeBeat, setActiveBeat] = useState(0);
  const countedCounters = useRef(new WeakSet<HTMLElement>());

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    if (quickView) {
      const chapterTrigger = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom top',
        refreshPriority: chapterRefreshPriority('about'),
        onUpdate: (self) => setChapterScroll(aboutChapterIndex, self.progress),
        onRefresh: (self) => {
          if (self.isActive) setChapterScroll(aboutChapterIndex, self.progress);
        },
        onLeave: () => setChapterScroll(aboutChapterIndex, 1),
        onLeaveBack: () => setChapterScroll(Math.max(0, aboutChapterIndex - 1), 1),
      });
      return () => chapterTrigger.kill();
    }

    const panel = section.querySelector<HTMLElement>('.about-panel');
    const unregisterLifecycle = registerChapterLifecycle('about', {
      enter: () => {
        if (panel) {
          gsap.to(panel, {
            borderColor: 'rgba(124, 92, 255, 0.62)',
            duration: 0.45,
            ease: 'expo.out',
            overwrite: true,
          });
        }
      },
      exit: () => {
        if (panel) {
          gsap.to(panel, {
            borderColor: 'rgba(175, 186, 221, 0.24)',
            duration: 0.45,
            ease: 'power3.inOut',
            overwrite: true,
          });
        }
      },
    });

    const media = gsap.matchMedia();
    const counters = Array.from(section.querySelectorAll<HTMLElement>('.counter-value[data-count]'));
    const createStoryTimeline = (reducedMotion: boolean) => {
      const beats = Array.from(section.querySelectorAll<HTMLElement>('.about-beat'));
      const lines = beats.map((beat) => Array.from(beat.querySelectorAll<HTMLElement>('.about-reveal-line')));
      const photoFrame = section.querySelector<HTMLElement>('.profile-frame');
      const photo = section.querySelector<HTMLElement>('.profile-photo');
      if (!beats.length || !photoFrame || !photo) return;
      setActiveBeat(0);
      const storyDuration = aboutChapterScrollLength / 100;
      const beatDuration = storyDuration / beats.length;

      gsap.set(beats, { autoAlpha: 0, y: reducedMotion ? 0 : 20 });
      gsap.set(beats[0], { autoAlpha: 1, y: 0 });
      if (reducedMotion) {
        gsap.set(lines.flat(), { clearProps: 'clipPath' });
        gsap.set(photoFrame, { clearProps: 'clipPath' });
        gsap.set(photo, { scale: 1 });
      } else {
        gsap.set(lines.flat(), { clipPath: 'inset(0 0 100% 0)' });
        gsap.set(photoFrame, { clipPath: 'inset(0 100% 0 0)' });
        gsap.set(photo, { scale: 1.1, transformOrigin: '50% 50%' });
      }

      const timelineProgress = { value: 0 };
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${window.innerHeight * aboutChapterScrollLength / 100}`,
          pin: section,
          pinSpacing: true,
          scrub: 0.65,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          refreshPriority: chapterRefreshPriority('about'),
          onToggle: (self) => {
            chapterScrollState.about.active = self.isActive;
            if (self.isActive) {
              section.dataset.chapterActive = 'true';
              setChapterScroll(aboutChapterIndex, self.progress);
            } else delete section.dataset.chapterActive;
          },
          onUpdate: (self) => {
            chapterScrollState.about.progress = self.progress;
            if (self.isActive) setChapterScroll(aboutChapterIndex, self.progress);
            const nextBeat = Math.min(beats.length - 1, Math.floor(self.progress * beats.length));
            setActiveBeat((currentBeat) => currentBeat === nextBeat ? currentBeat : nextBeat);
          },
          onRefresh: (self) => {
            if (self.isActive) setChapterScroll(aboutChapterIndex, self.progress);
          },
          onLeave: () => setChapterScroll(aboutChapterIndex, 1),
          onLeaveBack: () => setChapterScroll(Math.max(0, aboutChapterIndex - 1), 1),
        },
      });

      timeline.to(timelineProgress, { value: 1, duration: storyDuration, ease: 'power3.inOut' }, 0);

      if (!reducedMotion) {
        timeline
          .to(photoFrame, { clipPath: 'inset(0 0% 0 0)', duration: 0.42, ease: 'expo.out' }, 0)
          .to(photo, { scale: 1, duration: 0.55, ease: 'expo.out' }, 0);
      }

      beats.forEach((beat, index) => {
        if (index > 0) {
          const beatPosition = beatDuration * index;
          timeline
            .to(beats[index - 1], {
              autoAlpha: 0,
              y: reducedMotion ? 0 : -20,
              duration: 0.16,
              ease: 'power3.inOut',
            }, beatPosition)
            .fromTo(beat, {
              autoAlpha: 0,
              y: reducedMotion ? 0 : 20,
            }, {
              autoAlpha: 1,
              y: 0,
              duration: 0.16,
              ease: 'expo.out',
            }, beatPosition);
        }
        if (!reducedMotion && lines[index].length) {
          timeline.to(lines[index], {
            clipPath: 'inset(0 0 0% 0)',
            duration: 0.2,
            stagger: 0.08,
            ease: 'expo.out',
          }, beatDuration * index + beatDuration * 0.12);
        }
      });
    };

    const createCounterTriggers = () => {
      counters.forEach((counter) => {
        const target = Number(counter.dataset.count);
        if (!Number.isFinite(target)) {
          throw new Error('About counters require a numeric data-count value.');
        }
        if (countedCounters.current.has(counter)) {
          counter.textContent = String(target);
          return;
        }

        counter.textContent = '0';
        ScrollTrigger.create({
          trigger: section,
          start: 'top 60%',
          refreshPriority: chapterRefreshPriority('about') - 0.5,
          once: true,
          onEnter: () => {
            if (countedCounters.current.has(counter)) {
              counter.textContent = String(target);
              return;
            }
            countedCounters.current.add(counter);
            const value = { current: 0 };
            gsap.to(value, {
              current: target,
              snap: { current: 1 },
              duration: 1,
              ease: 'expo.out',
              onUpdate: () => { counter.textContent = String(value.current); },
              onComplete: () => { counter.textContent = String(target); },
            });
          },
        });
      });
    };

    media.add('(prefers-reduced-motion: no-preference)', () => {
      createStoryTimeline(false);
      createCounterTriggers();
    });
    media.add('(prefers-reduced-motion: reduce)', () => {
      counters.forEach((counter) => { counter.textContent = counter.dataset.count ?? '0'; });
      createStoryTimeline(true);
    });

    return () => {
      media.revert();
      unregisterLifecycle();
      gsap.killTweensOf(panel);
      chapterScrollState.about.active = false;
      chapterScrollState.about.progress = 0;
      counters.forEach((counter) => {
        counter.textContent = counter.dataset.count ?? counter.textContent;
      });
      delete section.dataset.chapterActive;
    };
  }, [quickView]);

  return (
    <section id="about" className="content-section about-section scroll-mt-24" ref={sectionRef}>
      <div className="about-story-layout">
        <div className="about-story-copy">
          <SectionHeading
            eyebrow="03 — THE FIRST STARS"
            title="The first stars ignite."
          />
          <div className="about-panel about-copy">
            <div className="about-beats" aria-live={quickView ? undefined : 'polite'} aria-atomic="true">
              {storyBeats.map((beat, index) => (
                <article
                  className="about-beat"
                  key={beat.title}
                  aria-hidden={!quickView && activeBeat !== index}
                >
                  <h3 className="about-beat-title">{beat.title}</h3>
                  <p className="about-beat-copy" aria-label={beat.copy}>
                    {beat.lines.map((line, lineIndex) => (
                      <span className="about-reveal-line" key={line}>
                        {line}{lineIndex < beat.lines.length - 1 ? ' ' : ''}
                      </span>
                    ))}
                  </p>
                </article>
              ))}
            </div>
            <ol className="about-beat-indicator" aria-label="About story beats">
              {storyBeats.map((beat, index) => (
                <li
                  className={activeBeat === index ? 'is-active' : undefined}
                  key={beat.title}
                  aria-current={!quickView && activeBeat === index ? 'step' : undefined}
                >
                  <span>0{index + 1}</span>
                  <span>{beat.title}</span>
                </li>
              ))}
            </ol>
            <div className="focus-grid about-focus-grid">
              {focusAreas.map(({ icon: Icon, title, copy }, index) => (
                <article className="focus-item" key={title}>
                  <span className="focus-index">0{index + 1}</span>
                  <Icon className="focus-icon" size={18} aria-hidden="true" />
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </article>
              ))}
            </div>
            <a className="text-link about-journey-link" href="#experience">
              The journey so far <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
          <div className="about-stats" aria-label="Portfolio milestones">
            {stats.map(({ label, value }) => (
              <div key={label}>
                <strong className="counter-value" data-count={value}>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
        <figure className="profile-frame">
          <Image
            src="/aarnav-anand.png"
            alt="Aarnav Anand"
            width={560}
            height={640}
            className="profile-photo"
            sizes="(max-width: 767px) 60vw, (max-width: 1400px) 34vw, 560px"
          />
          <figcaption className="profile-caption">AARNAV ANAND · EARTH, INDIA</figcaption>
        </figure>
      </div>
    </section>
  );
}
