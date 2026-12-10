'use client';

import { useEffect, useRef, useState, type FormEvent, type MouseEvent as ReactMouseEvent } from 'react';
import { ArrowUpRight, Check, Copy, Github, Linkedin, LoaderCircle, Mail, Send, Twitter } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  chapterRefreshPriority,
  chapterScrollState,
  chapters,
  setChapterScroll,
  registerChapterLifecycle,
} from '@/lib/chapters';
import { scrollToSection } from '@/lib/navigation';

gsap.registerPlugin(ScrollTrigger);

const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
const contactChapter = chapters.find(({ id }) => id === 'contact');
if (!contactChapter) throw new Error('The Contact chapter is missing from the chapter registry.');
const contactScrollLength = contactChapter.scrollLength;
const contactChapterIndex = chapters.findIndex(({ id }) => id === 'contact');

const socialLinks = [
  { label: 'GitHub', href: 'https://github.com/Aarnavanand', icon: Github },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/aarnav-anand-aa163728a/', icon: Linkedin },
  { label: 'X', href: 'https://x.com/_aarnavthakur_', icon: Twitter },
];

export function ContactSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const heading = section.querySelector<HTMLElement>('.contact-heading');
    const layout = section.querySelector<HTMLElement>('.contact-layout');
    if (!heading || !layout) return;

    const updateChapterState = (active: boolean, progress: number) => {
      chapterScrollState.contact.active = active;
      chapterScrollState.contact.progress = progress;
      if (active) setChapterScroll(contactChapterIndex, progress);
      if (active) section.dataset.chapterActive = 'true';
      else delete section.dataset.chapterActive;
    };
    const unregisterLifecycle = registerChapterLifecycle('contact', {
      enter: () => { section.dataset.chapterActive = 'true'; },
      exit: () => { delete section.dataset.chapterActive; },
    });
    const media = gsap.matchMedia();

    const createTimeline = (pin: boolean, reducedMotion: boolean) => {
      const pinStage = pin && section.scrollHeight <= window.innerHeight;
      const content = [heading, layout];
      gsap.set(content, { autoAlpha: 0, y: reducedMotion ? 0 : 20, filter: 'blur(8px)' });

      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => pinStage ? `+=${window.innerHeight * contactScrollLength / 100}` : 'bottom top',
          pin: pinStage ? section : false,
          pinSpacing: pinStage,
          scrub: reducedMotion ? false : 0.7,
          anticipatePin: pinStage ? 1 : 0,
          invalidateOnRefresh: true,
          refreshPriority: chapterRefreshPriority('contact'),
          onToggle: (self) => updateChapterState(self.isActive, self.progress),
          onUpdate: (self) => updateChapterState(self.isActive, self.progress),
          onLeave: () => setChapterScroll(contactChapterIndex, 1),
          onLeaveBack: () => setChapterScroll(contactChapterIndex - 1, 1),
        },
      });

      timeline.to(heading, {
        autoAlpha: 1,
        y: 0,
        filter: 'blur(0px)',
        duration: reducedMotion ? 0.4 : 0.55,
        ease: 'expo.out',
      }, 0);
      timeline.to(layout, {
        autoAlpha: 1,
        y: 0,
        filter: 'blur(0px)',
        duration: reducedMotion ? 0.4 : 0.55,
        ease: 'expo.out',
      }, reducedMotion ? 0.08 : 0.14);
      timeline.to({}, { duration: 1, ease: 'power3.inOut' }, 0);

      return () => {
        timeline.scrollTrigger?.kill();
        timeline.kill();
      };
    };

    media.add('(min-width: 761px) and (min-height: 900px) and (prefers-reduced-motion: no-preference)', () => createTimeline(true, false));
    media.add('(min-width: 761px) and (max-height: 899px) and (prefers-reduced-motion: no-preference)', () => createTimeline(false, false));
    media.add('(max-width: 760px) and (prefers-reduced-motion: no-preference)', () => createTimeline(false, false));
    media.add('(prefers-reduced-motion: reduce)', () => createTimeline(false, true));

    return () => {
      media.revert();
      unregisterLifecycle();
      updateChapterState(false, 0);
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('sending');
    setMessage('');

    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();

      if (!response.ok) throw new Error(result.error ?? 'Unable to send your message.');
      form.reset();
      setStatus('sent');
      setMessage("Message sent. I'll reply soon.");
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    }
  }

  async function copyEmail() {
    if (!contactEmail) return;

    try {
      await navigator.clipboard.writeText(contactEmail);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }
  }

  function focusContactForm(event: ReactMouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    scrollToSection('contact-form');
    formRef.current?.querySelector<HTMLInputElement>('input[name="name"]')?.focus({ preventScroll: true });
  }

  return (
    <section id="contact" ref={sectionRef} className="content-section contact-section scroll-mt-24">
      <header className="section-heading contact-heading">
        <p className="eyebrow">07 — EXPANSION</p>
        <h2>What's <span>next?</span></h2>
        <p className="section-description">Open to SDE-1 roles in Delhi NCR (Noida, Gurgaon) or remote.</p>
      </header>
      <div className="contact-layout">
        <div className="contact-direct">
          <span className="contact-icon"><Mail size={21} aria-hidden="true" /></span>
          <h3>Let's make what's next.</h3>
          <p>For an opportunity, a collaboration, or a thoughtful hello.</p>
          <a className="button button-primary magnetic-button contact-talk-button" href="#contact-form" onClick={focusContactForm}>
            <span>Let's talk</span> <ArrowUpRight size={16} aria-hidden="true" />
          </a>
          {contactEmail ? (
            <div className="contact-email-row">
              <a className="text-link contact-email" href={`mailto:${contactEmail}`}>{contactEmail}</a>
              <button className="contact-copy-button" type="button" onClick={copyEmail}>
                {copyStatus === 'copied' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                {copyStatus === 'copied' ? 'Copied' : 'Copy email'}
              </button>
              <span className="contact-copy-status" role="status" aria-live="polite">
                {copyStatus === 'error' ? 'Unable to copy email. Please copy it manually.' : ''}
              </span>
            </div>
          ) : (
            <p className="muted-copy">Set <code>NEXT_PUBLIC_CONTACT_EMAIL</code> to show a direct email.</p>
          )}
          <div className="social-links contact-social-links" role="group" aria-label="Social profiles">
            {socialLinks.map(({ label, href, icon: Icon }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                <Icon size={18} aria-hidden="true" />
              </a>
            ))}
          </div>
          <a className="resume-link" href="/resume.pdf" download>
            Download resume <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
        <form id="contact-form" ref={formRef} className="contact-form" onSubmit={handleSubmit}>
          <label>
            <span>Your name</span>
            <input name="name" autoComplete="name" required maxLength={100} />
          </label>
          <label>
            <span>Email address</span>
            <input name="email" type="email" autoComplete="email" required maxLength={254} />
          </label>
          <label>
            <span>Subject</span>
            <input name="subject" required maxLength={160} />
          </label>
          <label>
            <span>Message</span>
            <textarea name="message" rows={5} required maxLength={4000} />
          </label>
          <label className="honeypot" aria-hidden="true">
            <span>Leave this field empty</span><input name="company" tabIndex={-1} autoComplete="off" />
          </label>
          <button className="button button-primary" type="submit" disabled={status === 'sending'}>
            {status === 'sending' ? <LoaderCircle size={16} className="spin" /> : <Send size={16} />}
            {status === 'sending' ? 'Sending…' : 'Send message'}
          </button>
          <p className={`form-message form-message-${status}`} role={status === 'error' ? 'alert' : 'status'} aria-live="polite">
            {message}
          </p>
        </form>
      </div>
    </section>
  );
}
