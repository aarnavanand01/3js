'use client';

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { featuredProjects, moreProjects, projectAnchorId } from '@/data/projects';
import { skillGroups } from '@/data/skills';
import { skillRelations } from '@/data/skillRelations';
import {
  chapterRefreshPriority,
  chapterScrollState,
  chapters,
  setChapterScroll,
  registerChapterLifecycle,
} from '@/lib/chapters';
import { scrollToSection } from '@/lib/navigation';
import { SectionHeading } from './SectionHeading';

gsap.registerPlugin(ScrollTrigger);

const skillsChapter = chapters.find(({ id }) => id === 'skills');
if (!skillsChapter) throw new Error('The Skills chapter is missing from the chapter registry.');
const skillsScrollLength = skillsChapter.scrollLength;
const skillsChapterIndex = chapters.findIndex(({ id }) => id === 'skills');

const allSkills = skillGroups.flatMap((group) => group.skills);
const availableSkills = new Set<string>(allSkills);
const connectionKeys = new Set<string>();
const skillConnections = Object.entries(skillRelations).flatMap(([from, related = []]) => (
  related.flatMap((to) => {
    if (!availableSkills.has(from) || !availableSkills.has(to) || from === to) return [];
    const key = [from, to].sort().join('|');
    if (connectionKeys.has(key)) return [];
    connectionKeys.add(key);
    return [{ key, from, to }];
  })
)).slice(0, 60);
const allProjects = [...featuredProjects, ...moreProjects];

type ConnectionPath = {
  key: string;
  d: string;
};

function getScatterOffset(index: number, mobile: boolean) {
  const angle = index * 2.399963;
  const radius = 0.55 + ((index * 17) % 9) / 9;
  return {
    x: Math.cos(angle) * radius * (mobile ? 20 : 74),
    y: Math.sin(angle) * radius * (mobile ? 14 : 42),
    z: mobile ? 0 : ((index * 37) % 120) - 60,
    scale: 0.84 + ((index * 13) % 5) * 0.035,
  };
}

function getProjectUsage(skill: string) {
  return allProjects.filter(({ stack }) => stack.includes(skill));
}

function updateSkillProgress(
  section: HTMLElement,
  reducedMotion: boolean,
  mobile: boolean,
  driftTweens: gsap.core.Tween[],
  drifting: { current: boolean },
  self: ScrollTrigger,
) {
  chapterScrollState.skills.active = self.isActive;
  chapterScrollState.skills.progress = reducedMotion ? 1 : self.progress;
  if (self.isActive) setChapterScroll(skillsChapterIndex, reducedMotion ? 1 : self.progress);

  if (self.isActive) section.dataset.chapterActive = 'true';
  else delete section.dataset.chapterActive;

  const progress = reducedMotion ? 1 : self.progress;
  const phase = reducedMotion
    ? 'clustered'
    : mobile
      ? progress < 0.5 ? 'scatter' : 'gather'
      : progress < 0.33 ? 'scatter' : progress < 0.66 ? 'gather' : 'connect';
  section.dataset.phase = phase;

  const shouldDrift = !reducedMotion && self.isActive && phase === 'scatter';
  if (shouldDrift !== drifting.current) {
    drifting.current = shouldDrift;
    driftTweens.forEach((tween) => shouldDrift ? tween.play() : tween.pause());
  }
}

export function SkillsSection({ quickView }: { quickView: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const parallaxRef = useRef({ x: 0, y: 0 });
  const parallaxTweenRef = useRef<gsap.core.Tween | null>(null);
  const [activeSkill, setActiveSkill] = useState<string | null>(null);
  const [connectionPaths, setConnectionPaths] = useState<ConnectionPath[]>([]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const measureConnections = () => {
      const bounds = stage.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;

      const skillElements = new Map(
        Array.from(stage.querySelectorAll<HTMLElement>('[data-skill]'))
          .map((element) => [element.dataset.skill, element] as const),
      );
      const nextPaths = skillConnections.flatMap(({ key, from, to }) => {
        const fromElement = skillElements.get(from);
        const toElement = skillElements.get(to);
        if (!fromElement || !toElement) return [];
        const fromBounds = fromElement.getBoundingClientRect();
        const toBounds = toElement.getBoundingClientRect();
        const x1 = fromBounds.left + fromBounds.width / 2 - bounds.left;
        const y1 = fromBounds.top + fromBounds.height / 2 - bounds.top;
        const x2 = toBounds.left + toBounds.width / 2 - bounds.left;
        const y2 = toBounds.top + toBounds.height / 2 - bounds.top;
        return [{ key, d: `M ${x1} ${y1} L ${x2} ${y2}` }];
      });

      setConnectionPaths((current) => (
        current.length === nextPaths.length
          && current.every((path, index) => path.d === nextPaths[index]?.d)
          ? current
          : nextPaths
      ));
    };

    measureConnections();
    window.addEventListener('resize', measureConnections);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measureConnections);
    observer?.observe(stage);
    stage.querySelectorAll<HTMLElement>('[data-skill]').forEach((element) => observer?.observe(element));

    return () => {
      window.removeEventListener('resize', measureConnections);
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    if (quickView) {
      section.dataset.phase = 'clustered';
      chapterScrollState.skills.active = false;
      chapterScrollState.skills.progress = 1;
      const chapterTrigger = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom top',
        refreshPriority: chapterRefreshPriority('skills'),
        onUpdate: (self) => setChapterScroll(skillsChapterIndex, self.progress),
        onRefresh: (self) => {
          if (self.isActive) setChapterScroll(skillsChapterIndex, self.progress);
        },
        onLeave: () => setChapterScroll(skillsChapterIndex, 1),
        onLeaveBack: () => setChapterScroll(skillsChapterIndex - 1, 1),
      });
      return () => chapterTrigger.kill();
    }

    const lifecycle = {
      enter: () => { section.dataset.chapterActive = 'true'; },
      exit: () => { delete section.dataset.chapterActive; },
    };
    const unregisterLifecycle = registerChapterLifecycle('skills', lifecycle);
    const media = gsap.matchMedia();

    const createChapterTimeline = (reducedMotion: boolean, mobile: boolean) => {
      const tags = gsap.utils.toArray<HTMLElement>('[data-skill-tag]', section);
      const labels = gsap.utils.toArray<HTMLElement>('[data-cluster-label]', section);
      const paths = gsap.utils.toArray<SVGPathElement>('.skills-connection-path', section);
      const stage = stageRef.current;
      if (stage) stage.dataset.mobile = String(mobile);
      const drifting = { current: false };
      let driftTweens: gsap.core.Tween[] = [];
      const gatherEnd = mobile ? 0.5 : 0.33;
      const chapterTimeline = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${window.innerHeight * skillsScrollLength / 100}`,
          pin: section,
          pinSpacing: true,
          scrub: reducedMotion ? false : 0.75,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          refreshPriority: chapterRefreshPriority('skills'),
          onToggle: (self) => {
            chapterScrollState.skills.active = self.isActive;
            if (!self.isActive) {
              drifting.current = false;
              driftTweens.forEach((tween) => tween.pause());
            }
          },
          onUpdate: (self) => updateSkillProgress(section, reducedMotion, mobile, driftTweens, drifting, self),
          onRefresh: (self) => updateSkillProgress(section, reducedMotion, mobile, driftTweens, drifting, self),
          onLeave: () => setChapterScroll(skillsChapterIndex, 1),
          onLeaveBack: () => setChapterScroll(skillsChapterIndex - 1, 1),
        },
      });

      chapterTimeline.to({}, { duration: 1, ease: 'power3.inOut' }, 0);

      if (reducedMotion) {
        gsap.set(tags, { clearProps: 'transform,opacity' });
        gsap.set(labels, { autoAlpha: 1, y: 0 });
        gsap.set(paths, { strokeDashoffset: 0, autoAlpha: 0.65 });
        section.dataset.phase = 'clustered';
      } else {
        tags.forEach((tag, index) => {
          const scatter = getScatterOffset(index, mobile);
          gsap.set(tag, {
            x: scatter.x,
            y: scatter.y,
            z: scatter.z,
            scale: scatter.scale,
            opacity: 0.82,
            transformPerspective: 900,
          });
        });
        gsap.set(labels, { autoAlpha: 0, y: 14 });
        gsap.set(paths, { strokeDasharray: 1, strokeDashoffset: 1, autoAlpha: 0 });

        chapterTimeline.to(tags, {
          x: 0,
          y: 0,
          z: 0,
          scale: 1,
          opacity: 1,
          duration: gatherEnd,
          ease: 'expo.out',
        }, 0);

        labels.forEach((label, index) => {
          chapterTimeline.to(label, {
            autoAlpha: 1,
            y: 0,
            duration: 0.14,
            ease: 'expo.out',
          }, gatherEnd + 0.02 + index * (mobile ? 0.035 : 0.025));
        });

        if (!mobile) {
          chapterTimeline.to(paths, {
            strokeDashoffset: 0,
            autoAlpha: 0.68,
            duration: 0.34,
            stagger: { each: 0.012, from: 'start' },
            ease: 'expo.out',
          }, 0.66);
        }

        driftTweens = tags.map((tag, index) => gsap.to(tag, {
          rotationZ: index % 2 === 0 ? 1.4 : -1.4,
          duration: 3 + (index % 4) * 0.45,
          repeat: -1,
          yoyo: true,
          ease: 'power3.inOut',
          paused: true,
        }));
      }

      return () => {
        driftTweens.forEach((tween) => tween.kill());
        chapterTimeline.scrollTrigger?.kill();
        chapterTimeline.kill();
      };
    };

    media.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', () => createChapterTimeline(false, false));
    media.add('(max-width: 760px) and (prefers-reduced-motion: no-preference)', () => createChapterTimeline(false, true));
    media.add('(min-width: 761px) and (prefers-reduced-motion: reduce)', () => createChapterTimeline(true, false));
    media.add('(max-width: 760px) and (prefers-reduced-motion: reduce)', () => createChapterTimeline(true, true));

    return () => {
      media.revert();
      unregisterLifecycle();
      chapterScrollState.skills.active = false;
      chapterScrollState.skills.progress = 0;
      delete section.dataset.chapterActive;
      parallaxTweenRef.current?.kill();
    };
  }, [quickView]);

  function moveMobileGalaxy(event: ReactPointerEvent<HTMLDivElement>) {
    if (quickView || window.innerWidth > 760 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 12;
    const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 12;
    parallaxTweenRef.current?.kill();
    parallaxTweenRef.current = gsap.to(parallaxRef.current, {
      x,
      y,
      duration: 0.28,
      ease: 'power3.inOut',
      onUpdate: () => {
        stageRef.current?.style.setProperty('--skills-parallax-x', `${parallaxRef.current.x}px`);
        stageRef.current?.style.setProperty('--skills-parallax-y', `${parallaxRef.current.y}px`);
      },
    });
  }

  function resetMobileGalaxy() {
    parallaxTweenRef.current?.kill();
    parallaxTweenRef.current = gsap.to(parallaxRef.current, {
      x: 0,
      y: 0,
      duration: 0.28,
      ease: 'power3.inOut',
      onUpdate: () => {
        stageRef.current?.style.setProperty('--skills-parallax-x', `${parallaxRef.current.x}px`);
        stageRef.current?.style.setProperty('--skills-parallax-y', `${parallaxRef.current.y}px`);
      },
    });
  }

  function handleProjectLink(event: ReactMouseEvent<HTMLAnchorElement>, projectName: string) {
    if (quickView) return;
    event.preventDefault();
    scrollToSection(projectAnchorId(projectName));
  }

  return (
    <section
      id="skills"
      ref={sectionRef}
      className="content-section skills-section"
      data-phase={quickView ? 'clustered' : 'scatter'}
      data-quick-view={quickView ? 'true' : 'false'}
    >
      <div className="skills-chapter-content">
        <SectionHeading
          chapterId="skills"
          eyebrow="GALAXY FORMS"
          title="Stars gather into a galaxy."
          description="A growing toolkit for shaping, shipping, and supporting digital products."
        />
        <div
          className="skills-galaxy-stage"
          ref={stageRef}
          onPointerMove={moveMobileGalaxy}
          onPointerLeave={resetMobileGalaxy}
          onFocusCapture={(event) => {
            const skillTag = (event.target as HTMLElement).closest<HTMLElement>('[data-skill]');
            if (skillTag?.dataset.skill) setActiveSkill(skillTag.dataset.skill);
          }}
          onBlurCapture={(event) => {
            if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
              setActiveSkill(null);
            }
          }}
        >
          <span className="skills-galaxy-core" aria-hidden="true" />
          <svg
            className="skills-connections"
            aria-hidden="true"
            focusable="false"
            preserveAspectRatio="none"
          >
            {connectionPaths.map(({ key, d }) => {
              const highlighted = activeSkill !== null
                && skillConnections.some(({ key: connectionKey, from, to }) => (
                  connectionKey === key && (from === activeSkill || to === activeSkill)
                ));
              return (
                <path
                  className={`skills-connection-path${highlighted ? ' is-highlighted' : ''}`}
                  key={key}
                  d={d}
                  pathLength="1"
                  data-connection={key}
                />
              );
            })}
          </svg>
          <div className="skills-clusters">
            {skillGroups.map((group, groupIndex) => (
              <article
                className="skill-cluster"
                data-skill-cluster
                data-cluster-index={groupIndex}
                key={group.name}
              >
                <h3 className="skill-cluster-label" data-cluster-label>
                  <span>{String(groupIndex + 1).padStart(2, '0')}</span>
                  {group.name}
                </h3>
                <ul className="skill-cluster-list">
                  {group.skills.map((skill) => {
                    const projects = getProjectUsage(skill);
                    const tooltipId = `skill-tooltip-${skill.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
                    const selected = activeSkill === skill;
                    const related = activeSkill !== null && skillConnections.some(({ from, to }) => (
                      (from === activeSkill && to === skill) || (to === activeSkill && from === skill)
                    ));
                    return (
                      <li
                        className="skill-tag-item"
                        key={skill}
                        onMouseEnter={() => setActiveSkill(skill)}
                        onMouseLeave={() => setActiveSkill(null)}
                        onFocus={() => setActiveSkill(skill)}
                        onBlur={(event) => {
                          if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
                            setActiveSkill(null);
                          }
                        }}
                      >
                        <button
                          className={`skills-galaxy-tag${selected ? ' is-selected' : ''}${related ? ' is-related' : ''}`}
                          type="button"
                          data-skill={skill}
                          data-skill-tag
                          aria-describedby={selected ? tooltipId : undefined}
                        >
                          {skill}
                        </button>
                        {selected && (
                          <span className="skill-tag-tooltip" id={tooltipId} role="tooltip">
                            <span className="skill-tooltip-label">Used in: </span>
                            {projects.length > 0 ? projects.map((project) => (
                              <a
                                href={`#${projectAnchorId(project.name)}`}
                                key={project.name}
                                onClick={(event) => handleProjectLink(event, project.name)}
                              >
                                {project.name}
                              </a>
                            )) : <span>No listed project yet.</span>}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </article>
            ))}
          </div>
          <ul className="skills-accessible-fallback sr-only" aria-label="Skills grouped by cluster">
            {skillGroups.map((group) => (
              <li key={group.name}>
                <span>{group.name}</span>
                <ul>
                  {group.skills.map((skill) => <li key={skill}>{skill}</li>)}
                </ul>
              </li>
            ))}
          </ul>
        </div>
        <p className="skills-footnote">The best tool is the one that makes the product better.</p>
      </div>
    </section>
  );
}
