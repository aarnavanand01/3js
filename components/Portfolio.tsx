'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Menu, X } from 'lucide-react';
import { ChapterHud } from '@/components/ChapterHud';
import { CustomCursor } from '@/components/InterfaceEffects';
import { ScrollChoreography } from '@/components/ScrollChoreography';
import { AboutSection } from '@/components/sections/AboutSection';
import { ContactSection } from '@/components/sections/ContactSection';
import { ExperienceSection } from '@/components/sections/ExperienceSection';
import { HeroSection } from '@/components/sections/HeroSection';
import { ProjectsSection } from '@/components/sections/ProjectsSection';
import { SkillsSection } from '@/components/sections/SkillsSection';
import { chapters } from '@/lib/chapters';
import { scrollToSection, scrollToTop } from '@/lib/navigation';

const SpaceExperience = dynamic(() => import('@/components/SpaceExperience'), { ssr: false });
const SpaceLayer = dynamic(() => import('@/components/SpaceLayer'), { ssr: false });
const BigBangIntro = dynamic(() => import('@/components/BigBangIntro'), { ssr: false });

const navigation = chapters
  .filter(({ id }) => id !== 'intro' && id !== 'hero')
  .map(({ title, targetId }) => [title, `#${targetId}`] as const);

const viewPreferenceKey = 'aarnav-portfolio-view';

function supportsWebGL() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
  if (!context) return false;
  context.getExtension('WEBGL_lose_context')?.loseContext();
  return true;
}

function PortfolioShell({
  quickView,
  canUseSpaceView,
  onToggleView,
}: {
  quickView: boolean;
  canUseSpaceView: boolean;
  onToggleView: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className={`portfolio-shell${quickView ? ' quick-view' : ''}`}>
      {!quickView && (
        <SpaceExperience>
          <SpaceLayer />
          <BigBangIntro />
        </SpaceExperience>
      )}
      <ScrollChoreography quickView={quickView} />
      <CustomCursor />
      <ChapterHud />
      <header className="site-header">
        <a className="wordmark" href="#home" aria-label="Aarnav Anand — home">
          <span className="wordmark-mark">A</span>
          <span>AARNAV ANAND<span className="wordmark-dot">.</span></span>
        </a>
        <button
          type="button"
          className="menu-toggle"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav id="primary-navigation" className={`site-nav${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
          {navigation.map(([label, href]) => (
            <a
              key={href}
              href={href}
              onClick={(event) => {
                setMenuOpen(false);
                if (!quickView || href === '#contact') {
                  event.preventDefault();
                  scrollToSection(href.slice(1));
                }
              }}
            >
              {label}
            </a>
          ))}
          <a
            className="nav-availability"
            href="#contact"
            onClick={(event) => {
              event.preventDefault();
              setMenuOpen(false);
              scrollToSection('contact');
            }}
          >
            <span /> Available
          </a>
          <a className="nav-resume" href="/resume.pdf" download>Resume</a>
          <button
            type="button"
            className="nav-view-toggle"
            aria-label={`Switch to ${quickView ? 'space' : 'quick'} view`}
            aria-pressed={quickView}
            disabled={quickView && !canUseSpaceView}
            onClick={() => {
              setMenuOpen(false);
              onToggleView();
            }}
          >
            Quick view
          </button>
        </nav>
      </header>
      <main id="journey" className="journey" tabIndex={-1}>
        {chapters.map(({ id }) => {
          switch (id) {
            case 'hero': return <HeroSection key={id} />;
            case 'about': return <AboutSection key={id} quickView={quickView} />;
            case 'skills': return <SkillsSection key={id} quickView={quickView} />;
            case 'projects': return <ProjectsSection key={id} />;
            case 'experience': return <ExperienceSection key={id} quickView={quickView} />;
            case 'contact': return <ContactSection key={id} />;
            default: return null;
          }
        })}
      </main>
      <footer className="site-footer">
        <a className="wordmark" href="#home">
          <span className="wordmark-mark">A</span><span>AARNAV ANAND<span className="wordmark-dot">.</span></span>
        </a>
        <p>Designed and built with curiosity, somewhere in the universe.</p>
        <a className="model-credit" href="https://poly.pizza/m/3hC2i0CTuO" target="_blank" rel="noreferrer">
          Astronaut model by Quaternius · CC0
        </a>
        <a
          href="#home"
          onClick={(event) => {
            event.preventDefault();
            scrollToTop();
          }}
        >
          Back to top ↑
        </a>
        <div className="footer-ending">
          <p className="footer-closing-line">The universe is still expanding.</p>
          <span className="footer-copyright">© {new Date().getFullYear()} Aarnav Anand</span>
        </div>
      </footer>
    </div>
  );
}

export function Portfolio() {
  const [quickView, setQuickView] = useState(true);
  const [canUseSpaceView, setCanUseSpaceView] = useState(false);

  useEffect(() => {
    const webglAvailable = supportsWebGL();
    const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    const lowMemory = typeof deviceMemory === 'number' && deviceMemory <= 4;
    setCanUseSpaceView(webglAvailable);

    try {
      const savedPreference = window.localStorage.getItem(viewPreferenceKey);
      const savedQuickView = savedPreference === 'quick';
      const savedSpaceView = savedPreference === 'space';
      setQuickView(!webglAvailable || (savedQuickView || (!savedSpaceView && lowMemory)));
    } catch (error) {
      console.warn('Unable to read the saved portfolio view preference.', error);
      setQuickView(!webglAvailable || lowMemory);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.portfolioView = quickView ? 'quick' : 'space';
    return () => {
      delete document.documentElement.dataset.portfolioView;
    };
  }, [quickView]);

  function toggleView() {
    if (quickView && !canUseSpaceView) return;
    const nextQuickView = !quickView;
    setQuickView(nextQuickView);
    try {
      window.localStorage.setItem(viewPreferenceKey, nextQuickView ? 'quick' : 'space');
    } catch (error) {
      console.warn('Unable to save the portfolio view preference.', error);
    }
  }

  const portfolio = (
    <PortfolioShell
      quickView={quickView}
      canUseSpaceView={canUseSpaceView}
      onToggleView={toggleView}
    />
  );

  return (
    <>
      <a className="skip-link" href="#journey">Skip to content</a>
      {portfolio}
    </>
  );
}
