'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  chapterRefreshPriority,
  chapters,
  getChapterScrollSnapshot,
  setChapterScroll,
  subscribeToChapterScroll,
} from '@/lib/chapters';

gsap.registerPlugin(ScrollTrigger);

const projectPinId = 'projects-horizontal-pin';

export function ScrollChoreography({ quickView }: { quickView: boolean }) {
  useEffect(() => {
    const media = gsap.matchMedia();
    const space = document.querySelector<HTMLElement>('.space-canvas');
    const projectChapterIndex = chapters.findIndex(({ id }) => id === 'projects');
    const createProjectProgressTrigger = () => {
      const section = document.querySelector<HTMLElement>('#projects');
      if (!section) return;
      const trigger = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom top',
        refreshPriority: chapterRefreshPriority('projects'),
        onUpdate: (self) => setChapterScroll(projectChapterIndex, self.progress),
        onRefresh: (self) => {
          if (self.isActive) setChapterScroll(projectChapterIndex, self.progress);
        },
        onLeave: () => setChapterScroll(projectChapterIndex, 1),
        onLeaveBack: () => setChapterScroll(projectChapterIndex - 1, 1),
      });
      return () => trigger.kill();
    };
    const projectImages = Array.from(document.querySelectorAll<HTMLImageElement>('.project-grid img'));
    let refreshFrame: number | undefined;
    let resizeTimer: number | undefined;
    let active = true;
    let previousChapterIndex = getChapterScrollSnapshot().chapterIndex;

    const scheduleRefresh = () => {
      if (!active) return;
      if (refreshFrame !== undefined) cancelAnimationFrame(refreshFrame);
      refreshFrame = requestAnimationFrame(() => {
        refreshFrame = undefined;
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      });
    };
    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(scheduleRefresh, 150);
    };
    const handleChapterChange = () => {
      const { chapterIndex } = getChapterScrollSnapshot();
      if (chapterIndex === previousChapterIndex) return;
      previousChapterIndex = chapterIndex;
      if (space) {
        gsap.to(space, {
          '--warp-flash': 0.16,
          duration: 0.14,
          yoyo: true,
          repeat: 1,
          ease: 'power3.inOut',
          overwrite: true,
        });
      }
    };
    const unsubscribeFromChapterScroll = subscribeToChapterScroll(handleChapterChange);
    const onProjectImageLoad = () => scheduleRefresh();
    projectImages.forEach((image) => image.addEventListener('load', onProjectImageLoad, { once: true }));
    window.addEventListener('load', scheduleRefresh);
    window.addEventListener('resize', handleResize);
    document.fonts?.ready.then(scheduleRefresh);

    media.add('(prefers-reduced-motion: no-preference)', () => {
      const about = document.querySelector<HTMLElement>('#about');
      if (space && about) {
        gsap.to('.hero-name-char', {
          y: () => gsap.utils.random(-128, -68),
          x: () => gsap.utils.random(-30, 30),
          rotation: () => gsap.utils.random(-9, 9),
          opacity: 0,
          filter: 'blur(7px)',
          stagger: { each: 0.04, from: 'random' },
          ease: 'power3.inOut',
          scrollTrigger: {
            trigger: about,
            start: 'top bottom',
            end: 'top 28%',
            scrub: 0.7,
          },
        });
      }
    });

    media.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const projectGallery = document.querySelector<HTMLElement>('.project-gallery');
      const projectRail = document.querySelector<HTMLElement>('.project-rail');
      const projectTrack = document.querySelector<HTMLElement>('.project-grid');
      const projectCards = gsap.utils.toArray<HTMLElement>('.project-card');
      const timeline = document.querySelector<HTMLElement>('.timeline');
      const shouldPinProjects = !quickView || window.innerWidth >= 1024;
      const pinProjects = Boolean(projectGallery && projectRail && projectTrack && projectCards.length > 0 && shouldPinProjects);
      const cleanupProjectProgress = pinProjects ? undefined : createProjectProgressTrigger();

      if (pinProjects && projectGallery && projectRail && projectTrack) {
        const cardCount = projectCards.length;
        const trackDistance = () => {
          const firstCard = projectCards[0];
          const lastCard = projectCards[cardCount - 1];
          return Math.max(0, lastCard.offsetLeft - firstCard.offsetLeft);
        };
        const holdDistance = () => window.innerHeight * 0.15;
        let activeCardIndex = -1;
        const updateActiveCard = (progress: number) => {
          const index = Math.max(0, Math.min(cardCount - 1, Math.round(progress * (cardCount - 1))));
          if (index === activeCardIndex) return;
          activeCardIndex = index;
          window.dispatchEvent(new CustomEvent('portfolio:active-project', { detail: index }));
        };
        const projectTimeline = gsap.timeline({
          scrollTrigger: {
            id: projectPinId,
            trigger: projectGallery,
            start: 'top top+=88',
            end: () => `+=${trackDistance() + holdDistance()}`,
            pin: projectGallery,
            pinSpacing: true,
            scrub: true,
            snap: {
              snapTo: 1 / (cardCount - 1),
              duration: { min: 0.25, max: 0.5 },
              delay: 0.08,
              ease: 'power3.inOut',
            },
            invalidateOnRefresh: true,
            anticipatePin: 1,
            refreshPriority: chapterRefreshPriority('projects'),
            onUpdate: (self) => {
              setChapterScroll(projectChapterIndex, self.progress);
              updateActiveCard(self.progress);
            },
            onRefresh: (self) => {
              if (self.isActive) {
                setChapterScroll(projectChapterIndex, self.progress);
                updateActiveCard(self.progress);
              }
            },
            onLeave: () => {
              setChapterScroll(projectChapterIndex, 1);
              updateActiveCard(1);
            },
            onLeaveBack: () => setChapterScroll(projectChapterIndex - 1, 1),
          },
        });
        projectTimeline.to(projectTrack, {
          x: () => -trackDistance(),
          ease: 'none',
          roundProps: 'x',
          force3D: false,
        }, 0);

        gsap.from(projectCards, {
          y: 18,
          duration: 0.55,
          stagger: 0.06,
          ease: 'expo.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: projectGallery,
            start: 'top 82%',
            once: true,
          },
        });
      }

      if (timeline) {
        gsap.fromTo('.timeline-progress', { scaleY: 0 }, {
          scaleY: 1,
          ease: 'power3.inOut',
          scrollTrigger: {
            trigger: timeline,
            start: 'top 70%',
            end: 'bottom 60%',
            scrub: 0.7,
            refreshPriority: chapterRefreshPriority('experience') - 0.5,
          },
        });
        gsap.utils.toArray<HTMLElement>('.timeline-entry').forEach((entry, index) => {
          gsap.fromTo(entry,
            { x: index % 2 === 0 ? -28 : 28, opacity: 0, clipPath: 'inset(0 0 35% 0)' },
            {
              x: 0,
              opacity: 1,
              clipPath: 'inset(0 0 0 0)',
              duration: 0.7,
              ease: 'expo.out',
              scrollTrigger: {
                trigger: entry,
                start: 'top 82%',
                once: true,
                refreshPriority: chapterRefreshPriority('experience') - 0.5,
              },
            },
          );
        });
      }

      return () => cleanupProjectProgress?.();
    });

    media.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      const cleanupProjectProgress = createProjectProgressTrigger();
      gsap.utils.toArray<HTMLElement>('.content-section:not(#contact)').forEach((section) => {
        gsap.fromTo(section.querySelectorAll('.section-heading, .about-story-layout, .timeline-entry'),
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.08,
            ease: 'expo.out',
            scrollTrigger: { trigger: section, start: 'top 78%', once: true },
          },
        );
      });
      return () => cleanupProjectProgress?.();
    });

    media.add('(prefers-reduced-motion: reduce)', () => createProjectProgressTrigger());

    scheduleRefresh();

    return () => {
      active = false;
      if (refreshFrame !== undefined) cancelAnimationFrame(refreshFrame);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('load', scheduleRefresh);
      window.removeEventListener('resize', handleResize);
      projectImages.forEach((image) => image.removeEventListener('load', onProjectImageLoad));
      unsubscribeFromChapterScroll();
      media.revert();
    };
  }, [quickView]);

  return null;
}
