'use client';

import { useEffect, useRef, useState } from 'react';
import { useProgress } from '@react-three/drei';
import gsap from 'gsap';
import { introMotion } from '@/components/intro/introMotion';
import { chapters, registerChapterLifecycle } from '@/lib/chapters';
import { pauseSmoothScroll, resumeSmoothScroll } from '@/lib/navigation';

const sessionKey = 'aarnav-big-bang-intro-played';
const introName = 'AARNAV ANAND';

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
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const skipTweenRef = useRef<gsap.core.Tween | null>(null);
  const startedRef = useRef(false);
  const finishedRef = useRef(false);
  const heroEnteredRef = useRef(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const vignetteRef = useRef<HTMLDivElement>(null);
  const openingLineRef = useRef<HTMLParagraphElement>(null);
  const firstClaimRef = useRef<HTMLParagraphElement>(null);
  const secondClaimRef = useRef<HTMLParagraphElement>(null);
  const nameRef = useRef<HTMLParagraphElement>(null);
  const coreRef = useRef<HTMLSpanElement>(null);
  const flashRef = useRef<HTMLSpanElement>(null);
  const shockwaveRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const heroChapter = chapters.find(({ id }) => id === 'hero');
    const heroCopy = document.querySelector<HTMLElement>('.hero-copy');
    const heroLetters = gsap.utils.toArray<HTMLElement>('.hero-name-char');
    if (!heroChapter) throw new Error('The hero chapter is missing from the chapter registry.');
    if (!heroCopy || heroLetters.length === 0) throw new Error('The hero entrance targets are missing from the page.');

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
      introMotion.active = false;
      window.dispatchEvent(new Event('aarnav-intro-end'));
      root.classList.remove('intro-active');
      root.style.setProperty('--space-scene-opacity', '1');
      root.style.setProperty('--space-camera-scale', '1');
      if (journey) gsap.set(journey, { clearProps: 'opacity' });
      introMotion.tension = 0;
      introMotion.burst = 0;
      introMotion.settle = 0;
      introMotion.particleOpacity = 0;
      introMotion.nebulaOpacity = 0;
      introMotion.cameraPush = 0;
      introMotion.cameraShake = 0;
      introMotion.chromatic = 0;
      introMotion.bloom = 0;
      resumeSmoothScroll();
      setIsPlaying(false);
      setShowSkip(false);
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
      setShowSkip(true);
      root.classList.add('intro-active');
      root.style.setProperty('--space-scene-opacity', '0');
      root.style.setProperty('--space-camera-scale', '1.08');
      if (journey) gsap.set(journey, { opacity: 0 });
      pauseSmoothScroll();

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion) {
        master = gsap.timeline({ onComplete: finish });
        master
          .to(curtainRef.current, { '--intro-curtain-opacity': 0, duration: 1.2, ease: 'expo.out' }, 0)
          .to(root, { '--space-scene-opacity': 1, duration: 1.2, ease: 'expo.out' }, 0)
          .to(journey, { opacity: 1, duration: 1.2, ease: 'expo.out' }, 0)
          .addLabel('intro-complete', 1.2);
        timelineRef.current = master;
        return;
      }

      introMotion.active = true;
      window.dispatchEvent(new Event('aarnav-intro-start'));
      const timeline = gsap.timeline({ paused: true, onComplete: finish });
      timelineRef.current = timeline;
      master = timeline;
      const nameLetters = nameRef.current
        ? gsap.utils.toArray<HTMLElement>(nameRef.current.querySelectorAll('[data-intro-letter]'))
        : [];

      timeline
        .set(introMotion, {
          tension: 0,
          burst: 0,
          settle: 0,
          particleOpacity: 0,
          nebulaOpacity: 0,
          cameraPush: 0,
          cameraShake: 0,
          chromatic: 0,
          bloom: 0,
        }, 0)
        .set(root, { '--space-scene-opacity': 0, '--space-camera-scale': 1.08 }, 0)
        .set(journey, { opacity: 0 }, 0)
        .set([firstClaimRef.current, secondClaimRef.current, nameRef.current], { autoAlpha: 0, clipPath: 'inset(0 0 100% 0)' }, 0)
.to(introMotion, { tension: 1, particleOpacity: 0.86, duration: 2.5, ease: 'power2.in' }, 0)
        .to(vignetteRef.current, { opacity: 0.88, duration: 2.5, ease: 'power2.in' }, 0)
        .to(vignetteRef.current, { opacity: 0.26, duration: 0.48, ease: 'expo.out' }, 2.5)
        .to(vignetteRef.current, { opacity: 0, duration: 0.65, ease: 'power2.out' }, 7.85)
        .to(coreRef.current, {
          keyframes: [
            { scale: 1.25, duration: 0.74 },
            { scale: 0.78, duration: 0.55 },
            { scale: 1.48, duration: 0.46 },
            { scale: 0.76, duration: 0.34 },
            { scale: 1.9, duration: 0.28 },
            { scale: 0.025, duration: 0.13 },
          ],
          ease: 'none',
        }, 0)
        .fromTo(openingLineRef.current, { autoAlpha: 0, y: 8, clipPath: 'inset(0 0 100% 0)' }, {
          autoAlpha: 1,
          y: 0,
          clipPath: 'inset(0 0 0% 0)',
          duration: 0.7,
          ease: 'expo.out',
        }, 0.24)
        .to(openingLineRef.current, { autoAlpha: 0, clipPath: 'inset(100% 0 0 0)', duration: 0.24, ease: 'power3.in' }, 2.2)
        .set(introMotion, { tension: 0, cameraShake: 0.9, bloom: 1, chromatic: 1 }, 2.5)
        .to(flashRef.current, { autoAlpha: 1, duration: 0.045, ease: 'none' }, 2.5)
        .to(flashRef.current, { autoAlpha: 0, duration: 0.12, ease: 'power2.out' }, 2.545)
        .to(shockwaveRef.current, { scale: 34, autoAlpha: 0, duration: 0.52, ease: 'expo.out' }, 2.5)
        .to(introMotion, { chromatic: 0, duration: 0.035, ease: 'none' }, 2.517)
        .to(introMotion, { cameraShake: 0, bloom: 0, duration: 0.54, ease: 'expo.out' }, 2.54)
        .to(overlayRef.current, { x: 7, y: -5, duration: 0.045, repeat: 5, yoyo: true, ease: 'power3.inOut' }, 2.5)
        .to(overlayRef.current, { x: 0, y: 0, duration: 0.15, ease: 'expo.out' }, 3.02)
        .to(curtainRef.current, { '--intro-curtain-opacity': 0, duration: 0.3, ease: 'expo.out' }, 2.72)
        .to(introMotion, { burst: 1, nebulaOpacity: 0.85, cameraPush: 1, duration: 3.5, ease: 'expo.out' }, 3)
        .to(introMotion, { particleOpacity: 1, duration: 0.22, ease: 'expo.out' }, 3)
        .fromTo(firstClaimRef.current, { autoAlpha: 0, y: 18, clipPath: 'inset(0 0 100% 0)' }, {
          autoAlpha: 1,
          y: 0,
          clipPath: 'inset(0 0 0% 0)',
          duration: 0.6,
          ease: 'expo.out',
        }, 3.35)
        .fromTo(secondClaimRef.current, { autoAlpha: 0, y: 18, clipPath: 'inset(0 0 100% 0)' }, {
          autoAlpha: 1,
          y: 0,
          clipPath: 'inset(0 0 0% 0)',
          duration: 0.6,
          ease: 'expo.out',
        }, 5.05)
        .to([firstClaimRef.current, secondClaimRef.current], {
          autoAlpha: 0,
          clipPath: 'inset(100% 0 0 0)',
          duration: 0.36,
          ease: 'power3.in',
        }, 6.35)
        .to(introMotion, { settle: 1, cameraPush: 0, duration: 2, ease: 'power3.inOut' }, 6.5)
        .to(introMotion, { particleOpacity: 0, nebulaOpacity: 0, duration: 0.65, ease: 'power2.inOut' }, 7.95)
        .to(root, { '--space-scene-opacity': 1, duration: 1.45, ease: 'expo.out' }, 7.05)
        .to(journey, { opacity: 1, duration: 1.45, ease: 'expo.out' }, 7.05)
        .fromTo(nameRef.current, { autoAlpha: 0, clipPath: 'inset(0 0 100% 0)' }, {
          autoAlpha: 1,
          clipPath: 'inset(0 0 0% 0)',
          duration: 0.45,
          ease: 'expo.out',
        }, 6.72)
        .fromTo(nameLetters, { yPercent: 110, autoAlpha: 0, filter: 'blur(8px)' }, {
          yPercent: 0,
          autoAlpha: 1,
          filter: 'blur(0px)',
          duration: 0.75,
          stagger: 0.055,
          ease: 'expo.out',
          clearProps: 'transform,filter,opacity,visibility',
        }, 6.82)
        .to(nameRef.current, { autoAlpha: 0, duration: 0.38, ease: 'power2.in' }, 8.22)
        .to(root, { '--space-camera-scale': 1, duration: 1.15, ease: 'expo.out' }, 7.55)
        .addLabel('intro-complete', 8.7);

      timeline.play(0);
    };

    const unregisterHero = registerChapterLifecycle('hero', { enter: enterHero });
    try {
      if (window.sessionStorage.getItem(sessionKey) === 'true') {
        finishedRef.current = true;
        setIsPlaying(false);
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
      introMotion.active = false;
      window.dispatchEvent(new Event('aarnav-intro-end'));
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
      introMotion.tension = 0;
      introMotion.burst = 0;
      introMotion.settle = 0;
      introMotion.particleOpacity = 0;
      introMotion.nebulaOpacity = 0;
      introMotion.cameraPush = 0;
      introMotion.cameraShake = 0;
      introMotion.chromatic = 0;
      introMotion.bloom = 0;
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
      <div className="intro-vignette" ref={vignetteRef} aria-hidden="true" />
      <span className="intro-core" ref={coreRef} aria-hidden="true" />
      <span className="intro-flash" ref={flashRef} aria-hidden="true" />
      <span className="intro-shockwave" ref={shockwaveRef} aria-hidden="true" />
      <p className="intro-opening-line" ref={openingLineRef}>Before anything, there was nothing.</p>
      <div className="intro-claims">
        <p ref={firstClaimRef}>Then, a single point.</p>
        <p ref={secondClaimRef}>Then, everything.</p>
      </div>
      <p className="intro-name" ref={nameRef} aria-label="Aarnav Anand">
        {Array.from(introName, (letter, index) => letter === ' '
          ? <span key={`${letter}-${index}`} aria-hidden="true">&nbsp;</span>
          : <span key={`${letter}-${index}`} data-intro-letter aria-hidden="true">{letter}</span>)}
      </p>
      {showSkip && (
        <button className="intro-skip" type="button" onClick={skipIntro}>
          Skip intro
        </button>
      )}
      <AssetProgress />
    </div>
  );
}
