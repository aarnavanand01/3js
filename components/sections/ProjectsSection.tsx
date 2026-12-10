'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, Github, Globe2 } from 'lucide-react';
import { featuredProjects, moreProjects, projectAnchorId } from '@/data/projects';
import { SectionHeading } from './SectionHeading';

const projectActiveEvent = 'portfolio:active-project';
const carouselProjects = [...featuredProjects, ...moreProjects.slice(0, 2)];
const supplementalProjects = moreProjects.slice(2);

export function ProjectsSection() {
  const galleryRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const onActiveProject = (event: Event) => {
      const index = (event as CustomEvent<number>).detail;
      if (Number.isInteger(index)) setActiveIndex(index);
    };
    const gallery = galleryRef.current;
    const rail = railRef.current;
    if (!gallery || !rail) return;

    let frame = 0;
    const syncNativeRail = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (window.innerWidth >= 1024 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const cards = Array.from(gallery.querySelectorAll<HTMLElement>('.project-card'));
        const railLeft = rail.getBoundingClientRect().left;
        const nearestIndex = cards.reduce((nearest, card, index) => (
          Math.abs(card.getBoundingClientRect().left - railLeft)
            < Math.abs(cards[nearest].getBoundingClientRect().left - railLeft)
            ? index
            : nearest
        ), 0);
        setActiveIndex(nearestIndex);
      });
    };

    window.addEventListener(projectActiveEvent, onActiveProject);
    rail.addEventListener('scroll', syncNativeRail, { passive: true });
    window.addEventListener('resize', syncNativeRail, { passive: true });
    syncNativeRail();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener(projectActiveEvent, onActiveProject);
      rail.removeEventListener('scroll', syncNativeRail);
      window.removeEventListener('resize', syncNativeRail);
    };
  }, []);

  return (
    <section id="projects" className="content-section scroll-mt-24">
      <SectionHeading
        chapterId="projects"
        eyebrow="SELECTED MISSIONS"
        title="Work made to move things forward."
        description="A selection of ideas turned into useful software."
      />
      <div className="project-gallery" ref={galleryRef}>
        <div className="project-rail" ref={railRef} role="region" aria-label="Featured projects" tabIndex={0}>
          <div className="project-grid">
            {carouselProjects.map((project, index) => (
            <article
              id={projectAnchorId(project.name)}
              className={`project-card project-card-${index + 1}`}
              data-active={activeIndex === index}
              key={project.name}
            >
              <div className="project-art">
                {project.image ? (
                  <Image
                    src={project.image}
                    alt={`${project.name} preview`}
                    width={920}
                    height={520}
                    className="project-image"
                    sizes="(max-width: 1023px) min(70vw, 480px), 42vw"
                  />
                ) : (
                  <div className="project-orbit-art" aria-hidden="true">
                    <span className="orbit orbit-one" /><span className="orbit orbit-two" />
                    <span className="orbit-core">{String(index + 1).padStart(2, '0')}</span>
                  </div>
                )}
                <span className="project-category">{project.category}</span>
              </div>
              <div className="project-body">
                <h3>{project.name}</h3>
                <p className="project-summary">{project.summary}</p>
                <dl className="project-details">
                  <div><dt>Problem</dt><dd>{project.problem}</dd></div>
                  <div><dt>Result</dt><dd>{project.result}</dd></div>
                </dl>
                <ul className="tag-list" aria-label={`${project.name} technology stack`}>
                  {project.stack.map((item) => <li key={item}>{item}</li>)}
                </ul>
                <div className="project-links">
                  {project.demoUrl && (
                    <a href={project.demoUrl} target="_blank" rel="noreferrer">
                      <Globe2 size={15} aria-hidden="true" /> Demo
                    </a>
                  )}
                  {!project.demoUrl && (
                    <a href="#contact"><Globe2 size={15} aria-hidden="true" /> Request demo</a>
                  )}
                  {project.codeUrl && (
                    <a href={project.codeUrl} target="_blank" rel="noreferrer">
                      <Github size={15} aria-hidden="true" /> Code
                    </a>
                  )}
                  {!project.codeUrl && (
                    <a href="#contact"><Github size={15} aria-hidden="true" /> Request code</a>
                  )}
                </div>
              </div>
            </article>
            ))}
          </div>
        </div>
      </div>
      <div className="more-projects">
        <div className="more-projects-heading">
          <p className="eyebrow">MORE PROJECTS</p>
          <span>Other experiments from the universe</span>
        </div>
        <ul>
          {supplementalProjects.map((project) => (
            <li id={projectAnchorId(project.name)} key={project.name}>
              <div>
                <span className="more-project-category">{project.category}</span>
                <h3>{project.name}</h3>
                <p>{project.summary}</p>
              </div>
              <a
                href={project.demoUrl ?? project.codeUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open ${project.name} ${project.demoUrl ? 'demo' : 'source code'}`}
              >
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
