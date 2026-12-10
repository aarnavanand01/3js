'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowUpRight, Orbit } from 'lucide-react';
import { chapterRefreshPriority, chapters, setChapterScroll } from '@/lib/chapters';
import { scrollToSection } from '@/lib/navigation';

gsap.registerPlugin(ScrollTrigger);

const heroChapterIndex = chapters.findIndex(({ id }) => id === 'hero');

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const context = gsap.context(() => {
      const progressTimeline = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom top',
          refreshPriority: chapterRefreshPriority('hero'),
          onUpdate: (self) => setChapterScroll(heroChapterIndex, self.progress),
          onRefresh: (self) => {
            if (self.isActive) setChapterScroll(heroChapterIndex, self.progress);
          },
          onLeave: () => setChapterScroll(heroChapterIndex, 1),
        },
      });
      progressTimeline.to({}, { duration: 1 });
    }, section);

    return () => context.revert();
  }, []);

  return (
    <section id="home" ref={sectionRef} className="hero-section scroll-mt-24">
      <div className="hero-copy">
        <p className="eyebrow"><Orbit size={15} aria-hidden="true" /> DEVELOPER · BUILDER · EXPLORER</p>
        <h1 className="hero-title" aria-label="Aarnav Anand">
          <span className="hero-name" aria-hidden="true">
            <span className="hero-name-line hero-name-outline">
              {Array.from('AARNAV').map((character, index) => (
                <span className="hero-name-char" key={`first-${character}-${index}`}>{character}</span>
              ))}
            </span>
            <span className="hero-name-line hero-name-gradient">
              <span className="hero-name-gradient-text">
                {Array.from('ANAND').map((character, index) => (
                  <span className="hero-name-char" key={`last-${character}-${index}`}>{character}</span>
                ))}
              </span>
            </span>
          </span>
        </h1>
        <p className="hero-role">Full stack developer</p>
        <p className="hero-pitch">
          Final-year CSE student. Tech lead. Founder. I turn ideas into shipped products.
        </p>
        <div className="hero-actions">
          <a
            className="button button-primary"
            href="#projects"
            onClick={(event) => {
              event.preventDefault();
              scrollToSection('projects');
            }}
          >
            <span>View work</span> <ArrowDown size={16} aria-hidden="true" />
          </a>
          <a
            className="button button-quiet"
            href="#contact"
            onClick={(event) => {
              event.preventDefault();
              scrollToSection('contact');
            }}
          >
            <span>Contact</span> <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
        <div className="hero-coordinate" aria-hidden="true">
          <span>28° 27&apos; N</span><i /> <span>77° 01&apos; E</span>
        </div>
      </div>
      <a
        className="scroll-cue"
        href="#about"
        onClick={(event) => {
          event.preventDefault();
          scrollToSection('about');
        }}
      >
        <span>Scroll to continue</span>
        <ArrowDown className="scroll-arrow" size={16} aria-hidden="true" />
      </a>
    </section>
  );
}
