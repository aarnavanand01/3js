'use client';

import { useEffect } from 'react';

export function CustomCursor() {
  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reducedMotion.matches) return;

    const cursor = document.querySelector<HTMLElement>('.custom-cursor');
    const ring = document.querySelector<HTMLElement>('.custom-cursor-ring');
    if (!cursor || !ring) return;

    let ringFrame = 0;
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let ringX = x;
    let ringY = y;
    let ringVelocityX = 0;
    let ringVelocityY = 0;

    const animateRing = () => {
      ringFrame = 0;
      ringVelocityX = (ringVelocityX + (x - ringX) * 0.16) * 0.72;
      ringVelocityY = (ringVelocityY + (y - ringY) * 0.16) * 0.72;
      ringX += ringVelocityX;
      ringY += ringVelocityY;
      if (Math.abs(x - ringX) < 0.04 && Math.abs(ringVelocityX) < 0.04) {
        ringX = x;
        ringVelocityX = 0;
      }
      if (Math.abs(y - ringY) < 0.04 && Math.abs(ringVelocityY) < 0.04) {
        ringY = y;
        ringVelocityY = 0;
      }
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      if (ringVelocityX !== 0 || ringVelocityY !== 0 || ringX !== x || ringY !== y) {
        ringFrame = requestAnimationFrame(animateRing);
      }
    };

    const move = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (!ringFrame) ringFrame = requestAnimationFrame(animateRing);
    };
    const hover = (event: PointerEvent) => {
      const target = event.target;
      const elementTarget = target instanceof Element ? target : null;
      const isField = Boolean(elementTarget?.closest('input, textarea, select, [contenteditable="true"]'));
      const isView = Boolean(elementTarget?.closest('.project-card'));
      const isInteractive = Boolean(elementTarget?.closest('a, button')) || isView;
      cursor.classList.toggle('is-hidden', isField);
      ring.classList.toggle('is-hidden', isField);
      cursor.classList.toggle('is-hovering', isInteractive && !isField);
      ring.classList.toggle('is-hovering', isInteractive && !isField);
      ring.classList.toggle('is-view', isView && !isField);
    };
    const press = () => ring.classList.add('is-pressed');
    const release = () => ring.classList.remove('is-pressed');

    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerover', hover, { passive: true });
    document.addEventListener('pointerdown', press, { passive: true });
    document.addEventListener('pointerup', release, { passive: true });

    const magneticLinks = Array.from(document.querySelectorAll<HTMLElement>('.magnetic-button'));
    const magneticListeners = magneticLinks.map((element) => {
      let targetX = 0;
      let targetY = 0;
      let currentX = 0;
      let currentY = 0;
      let velocityX = 0;
      let velocityY = 0;
      let frame = 0;

      const animateMagnet = () => {
        frame = 0;
        velocityX = (velocityX + (targetX - currentX) * 0.18) * 0.68;
        velocityY = (velocityY + (targetY - currentY) * 0.18) * 0.68;
        currentX += velocityX;
        currentY += velocityY;

        if (Math.abs(targetX - currentX) < 0.04 && Math.abs(velocityX) < 0.04) {
          currentX = targetX;
          velocityX = 0;
        }
        if (Math.abs(targetY - currentY) < 0.04 && Math.abs(velocityY) < 0.04) {
          currentY = targetY;
          velocityY = 0;
        }

        element.style.setProperty('--magnetic-x', `${currentX}px`);
        element.style.setProperty('--magnetic-y', `${currentY}px`);
        if (velocityX !== 0 || velocityY !== 0 || currentX !== targetX || currentY !== targetY) {
          frame = requestAnimationFrame(animateMagnet);
        }
      };
      const setTarget = (x: number, y: number) => {
        targetX = x;
        targetY = y;
        if (!frame) frame = requestAnimationFrame(animateMagnet);
      };
      const moveMagnet = (event: PointerEvent) => {
        if (event.pointerType === 'touch') return;
        const bounds = element.getBoundingClientRect();
        const nearestX = Math.max(bounds.left, Math.min(event.clientX, bounds.right));
        const nearestY = Math.max(bounds.top, Math.min(event.clientY, bounds.bottom));
        const distance = Math.hypot(event.clientX - nearestX, event.clientY - nearestY);
        const influence = Math.max(0, 1 - distance / 60);
        const offsetX = (event.clientX - (bounds.left + bounds.width / 2)) * 0.18 * influence;
        const offsetY = (event.clientY - (bounds.top + bounds.height / 2)) * 0.18 * influence;
        setTarget(Math.max(-14, Math.min(14, offsetX)), Math.max(-10, Math.min(10, offsetY)));
      };
      const resetMagnet = () => setTarget(0, 0);
      window.addEventListener('pointermove', moveMagnet, { passive: true });
      window.addEventListener('blur', resetMagnet);
      return {
        dispose: () => {
          window.removeEventListener('pointermove', moveMagnet);
          window.removeEventListener('blur', resetMagnet);
          if (frame) cancelAnimationFrame(frame);
          element.style.removeProperty('--magnetic-x');
          element.style.removeProperty('--magnetic-y');
        },
      };
    });

    return () => {
      cancelAnimationFrame(ringFrame);
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerover', hover);
      document.removeEventListener('pointerdown', press);
      document.removeEventListener('pointerup', release);
      magneticListeners.forEach(({ dispose }) => dispose());
    };
  }, []);

  return (
    <>
      <span className="custom-cursor" aria-hidden="true" />
      <span className="custom-cursor-ring" aria-hidden="true">
        <span className="custom-cursor-label">View</span>
      </span>
    </>
  );
}
