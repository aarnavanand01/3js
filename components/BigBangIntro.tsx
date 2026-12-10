'use client';

import { useEffect, useRef, useState } from 'react';
import { useProgress } from '@react-three/drei';
import gsap from 'gsap';
import { IntroParticles } from '@/components/IntroParticles';
import { introMotion } from '@/components/intro/introMotion';
import { chapters, registerChapterLifecycle } from '@/lib/chapters';
import { pauseSmoothScroll, resumeSmoothScroll } from '@/lib/navigation';

const sessionKey = 'aarnav-big-bang-intro-played';

function AssetProgress() {
  const { progress, errors } = useProgress();

  return (
    <div
      className="intro-progress"
      role={errors.length ? 'status' : 'progressbar'}
      aria-label={errors.length ? `Asset loading issue: ${errors.join(', ')}` : 'Loading space assets'}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
    >
      <span style={{ width: `${progress}%` }} />
      {errors.length > 0 && <span className="sr-only">Some space assets could not be preloaded.</span>}
    </div>
  );
}

export default function BigBangIntro() {
  const [isPlaying, setIsPlaying] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(sessionKey) !== 'true';
    } catch (error) {
      console.warn('Unable to read the intro session preference.', error);
      return true;
    }
  });
  const [showSkip, setShowSkip] = useState(false);
  const [particlesEnabled, setParticlesEnabled] = useState(false);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const skipTweenRef = useRef<gsap.core.Tween | null>(null);
  const startedRef = useRef(false);
  const finishedRef = useRef(false);
  const heroEnteredRef = useRef(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const openingLineRef = useRef<HTMLParagraphElement>(null);
  const firstClaimRef = useRef<HTMLParagraphElement>(null);
  const secondClaimRef = useRef<HTMLParagraphElement>(null);
  const coreRef = useRef<HTMLSpanElement>(null);
  const flashRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const heroChapter = chapters.find(({ id }) => id === 'hero');
    const heroCopy = document.querySelector<HTMLElement>('.hero-copy');
    const heroLetters = gsap.utils.toArray<HTMLElement>('.hero-name-char');
    if (!heroChapter) throw new Error('The hero chapter is missing from the chapter registry.');
    if (!heroCopy || heroLetters.length === 0) throw new Error('The hero entrance targets are missing from the page.');

    let skipTimer = 0;
    const root = document.documentElement;
    const journey = document.querySelector<HTMLElement>('#journey');
    if (!journey) throw new Error('The main journey is missing from the page.');
    let master: gsap.core.Timeline | null = null;
    let heroEntrance: gsap.core.Tween | null = null;
    let disposed = false;

    const enterHero = () => {
      if (heroEnteredRef.current) return;
      heroEnteredRef.current = true;
      root.dataset.heroEntered = 'true';
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        heroEntrance = gsap.fromTo(heroCopy, { autoAlpha: 0 }, {
          autoAlpha: 1,
          duration: 0.45,
          ease: 'expo.out',
        });
        return;
      }

      heroEntrance = gsap.fromTo(heroLetters, { yPercent: 112, autoAlpha: 0 }, {
        yPercent: 0,
        autoAlpha: 1,
        duration: 0.68,
        stagger: 0.04,
        ease: 'expo.out',
        clearProps: 'transform,opacity,visibility',
      });
    };

    const finish = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      root.classList.remove('intro-active');
      root.style.setProperty('--space-scene-opacity', '1');
      root.style.setProperty('--space-camera-scale', '1');
      if (journey) gsap.set(journey, { clearProps: 'opacity' });
      resumeSmoothScroll();
      setIsPlaying(false);
      setShowSkip(false);
      setParticlesEnabled(false);
      root.dataset.introComplete = 'true';

      try {
        window.sessionStorage.setItem(sessionKey, 'true');
      } catch (error) {
        console.warn('Unable to save the intro session preference.', error);
      }
      heroChapter.enter();
    };

    const start = () => {
      if (startedRef.current || finishedRef.current || disposed) return;
      startedRef.current = true;
      setIsPlaying(true);
      root.classList.add('intro-active');
      root.style.setProperty('--space-scene-opacity', '0');
      root.style.setProperty('--space-camera-scale', '1.08');
      if (journey) gsap.set(journey, { opacity: 0 });
      pauseSmoothScroll();

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setParticlesEnabled(!reducedMotion);
      skipTimer = window.setTimeout(() => setShowSkip(true), 500);

      if (reducedMotion) {
        master = gsap.timeline({ onComplete: finish });
        master
          .to(curtainRef.current, {
            '--intro-curtain-opacity': 0,
            duration: 1.5,
            ease: 'expo.out',
          }, 0)
          .to(root, {
            '--space-scene-opacity': 1,
            duration: 1.5,
            ease: 'expo.out',
          }, 0)
          .to(journey, { opacity: 1, duration: 1.5, ease: 'expo.out' }, 0)
          .addLabel('intro-complete', 1.5);
        timelineRef.current = master;
        return;
      }

      const timeline = gsap.timeline({ paused: true, onComplete: finish });
      timelineRef.current = timeline;
      master = timeline;
      timeline
        .set(introMotion, { burst: 0, cooling: 0, particleOpacity: 0, chromatic: 0, bloom: 0 }, 0)
        .set(root, { '--space-scene-opacity': 0, '--space-camera-scale': 1.08 }, 0)
        .set(journey, { opacity: 0 }, 0)
        .fromTo(coreRef.current, { scale: 1 }, {
          scale: 1.3,
          duration: 0.55,
          repeat: 2,
          yoyo: true,
          ease: 'power3.inOut',
        }, 0)
        .fromTo(openingLineRef.current, { autoAlpha: 0, y: 8 }, {
          autoAlpha: 1,
          y: 0,
          duration: 0.5,
          ease: 'expo.out',
        }, 0.25)
        .to(openingLineRef.current, { autoAlpha: 0, duration: 0.25, ease: 'power3.inOut' }, 2.05)
        .to(coreRef.current, { scale: 0.03, duration: 0.2, ease: 'power3.inOut' }, 2)
        .fromTo(flashRef.current, { autoAlpha: 0, scale: 0.15 }, {
          autoAlpha: 1,
          scale: 6,
          duration: 0.14,
          ease: 'expo.out',
        }, 2.08)
        .to(flashRef.current, { autoAlpha: 0, duration: 0.3, ease: 'power3.inOut' }, 2.22)
        .to(introMotion, { bloom: 1, chromatic: 1, duration: 0.08, ease: 'expo.out' }, 2.02)
        .to(introMotion, { bloom: 0, chromatic: 0, duration: 0.55, ease: 'expo.out' }, 2.3)
        .to(overlayRef.current, { x: 6, y: -6, duration: 0.06, repeat: 3, yoyo: true, ease: 'power3.inOut' }, 2.04)
        .to(overlayRef.current, { x: 0, y: 0, duration: 0.18, ease: 'expo.out' }, 2.4)
        .to(curtainRef.current, { '--intro-curtain-opacity': 0, duration: 0.4, ease: 'expo.out' }, 2.6)
        .to(introMotion, { particleOpacity: 1, duration: 0.3, ease: 'expo.out' }, 3)
        .to(introMotion, { burst: 1, duration: 4, ease: 'expo.out' }, 3)
        .to(introMotion, { cooling: 0.68, duration: 4, ease: 'power3.inOut' }, 3)
        .fromTo(firstClaimRef.current, { autoAlpha: 0, y: 18 }, {
          autoAlpha: 1,
          y: 0,
          duration: 0.55,
          ease: 'expo.out',
        }, 3.35)
        .fromTo(secondClaimRef.current, { autoAlpha: 0, y: 18 }, {
          autoAlpha: 1,
          y: 0,
          duration: 0.55,
          ease: 'expo.out',
        }, 5.2)
        .to(introMotion, { cooling: 1, duration: 3, ease: 'expo.out' }, 7)
        .to(introMotion, { particleOpacity: 0, duration: 3, ease: 'power3.inOut' }, 7)
        .to(root, { '--space-scene-opacity': 1, duration: 3, ease: 'expo.out' }, 7)
        .to([firstClaimRef.current, secondClaimRef.current], {
          autoAlpha: 0,
          duration: 0.4,
          ease: 'power3.inOut',
        }, 9.5)
        .to(root, { '--space-camera-scale': 1, duration: 2, ease: 'expo.out' }, 10)
        .to(journey, { opacity: 1, duration: 2, ease: 'expo.out' }, 10)
        .addLabel('intro-complete', 12);

      timeline.play(0);
    };

    const unregisterHero = registerChapterLifecycle('hero', { enter: enterHero });
    try {
      if (window.sessionStorage.getItem(sessionKey) === 'true') {
        finishedRef.current = true;
        setIsPlaying(false);
        setParticlesEnabled(false);
        root.dataset.introComplete = 'true';
        heroChapter.enter();
      } else {
        start();
      }
    } catch (error) {
      console.warn('Unable to read the intro session preference.', error);
      start();
    }

    return () => {
      disposed = true;
      window.clearTimeout(skipTimer);
      skipTweenRef.current?.kill();
      master?.kill();
      heroEntrance?.kill();
      unregisterHero();
      heroEnteredRef.current = false;
      delete root.dataset.heroEntered;
      delete root.dataset.introComplete;
      root.classList.remove('intro-active');
      root.style.removeProperty('--space-scene-opacity');
      root.style.removeProperty('--space-camera-scale');
      if (journey) gsap.set(journey, { clearProps: 'opacity' });
      resumeSmoothScroll();
      startedRef.current = false;
    };
  }, []);

  function skipIntro() {
    const master = timelineRef.current;
    if (!master || skipTweenRef.current || finishedRef.current) return;
    skipTweenRef.current = master.tweenTo('intro-complete', {
      duration: 0.45,
      ease: 'expo.out',
    });
  }

  if (!isPlaying) return null;

  return (
    <div className="intro-overlay" ref={overlayRef} aria-label="Big Bang introduction">
      <div className="intro-curtain" ref={curtainRef} />
      {particlesEnabled && (
        <IntroParticles />
      )}
      <span className="intro-core" ref={coreRef} aria-hidden="true" />
      <span className="intro-flash" ref={flashRef} aria-hidden="true" />
      <p className="intro-opening-line" ref={openingLineRef}>Before anything, there was nothing.</p>
      <div className="intro-claims">
        <p ref={firstClaimRef}>Then, a single point.</p>
        <p ref={secondClaimRef}>Then, everything.</p>
      </div>
      {showSkip && (
        <button className="intro-skip" type="button" onClick={skipIntro}>
          Skip intro
        </button>
      )}
      <AssetProgress />
    </div>
  );
}
