'use client';

import { useMemo } from "react";
import { Navigation, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, ExternalLink, Globe, Github } from "lucide-react";
import { motion } from "framer-motion";
import { sharedAnimationVariants } from "@/lib/animation-variants";

// Define the type for project categories
type ProjectCategory = {
  title: string;
  description: string;
  image: string;
  tags: string[];
  demoUrl: string;
  githubUrl: string;
};

type ProjectCategories = {
  [key: string]: ProjectCategory[];
};

// Mapping category names to icons
const categoryIcons: { [key: string]: React.ElementType } = {
  "Web Projects": Globe
};

const projectCategories: ProjectCategories = {
  "Web Projects": [ 
    {
      title: "Algorithm Visualizer",
      description: "Interactive tool for understanding sorting and pathfinding algorithms through animated visualizations.",
      image: "/Algorithm-Visualizer.png",
      tags: ["React", "Framer Motion", "TypeScript", "Tailwind"],
      demoUrl: "https://visual-algorithm-lab.vercel.app/",
      githubUrl: "https://github.com/Aarnavanand/visual-algorithm-lab",
    },
    {
      title: "IWRS",
      description: "Web application for configuring and managing randomized study workflows.",
      image: "/IWRSv1.png",
      tags: ["Next.js", "MongoDB", "Tailwind", "Next.js API Routes"],
      demoUrl: "https://interactive-web-randomization-system.vercel.app/",
      githubUrl: "https://github.com/Aarnavanand/Interactive-Web-Randomization-System",
    },
    {
      title: "Enterprise resource planning",
      description: "Resource management platform for organizing records, workflows, and day-to-day operations.",
      image: "/ERPv1.jpg",
      tags: ["Next.js", "Postgress", "Tailwind", "shadcn Ui Library"],
      demoUrl: "https://skoolmate.vercel.app/",
      githubUrl: "https://github.com/Aarnavanand/skool-mate",
    },
    {
      title: "hangman-code",
      description: "A fast programming concepts quiz with interactive rounds and clear feedback.",
      image: "/hangman.png",
      tags: ["React", "Tailwind", "TypeScript", "Framer Motion"],
      demoUrl: "https://hangman-code-game.vercel.app/",
      githubUrl: "https://github.com/Aarnavanand/hangman-code-game",
    },
  ],
  "AI/ML Projects": [
     {
       title: "Meddy Buddy",
       description: "Medicine recommendation prototype that suggests alternatives from a user's previous medicines.",
       image: "/meddypuddy.png",
       tags: ["streamlit", "pandas", "numpy", "pickle-mixin", "pillow", "scikit-learn"],
       demoUrl: "https://medi-buddy.streamlit.app/",
       githubUrl: "https://github.com/Aarnavanand/medi-buddy",
     },
     {
       title: "Movie Recommendation System",
       description: "Movie recommendation app using collaborative filtering to suggest titles from user input.",
       image: "/movie.png",
       tags: ["streamlit", "joblib", "scipy", "streamlit_lottie", "plotly"],
       demoUrl: "https://arnavanand.streamlit.app/",
       githubUrl: "https://github.com/Aarnavanand/movie-Recomandation-system-",
     },
     {
       title: "CommandPal",
       description: "AI tool that turns natural language instructions into practical terminal commands with Gemini.",
       image: "/commandpal.png",
       tags: ["Nextjs", "Typescript", "Shcadcn UI", "gen AI", "Gamini API"],
       demoUrl: "https://command-pal.vercel.app/",
       githubUrl: "https://github.com/Aarnavanand/CommandPal",
     },
     {
       title: "AI Chat",
       description: "Chat interface powered by Gemini, built for focused conversations with a clean web experience.",
       image: "/chat-bot.png",
       tags: ["Nextjs", "Typescript", "Shcadcn UI", "gen AI", "Gamini API"],
       demoUrl: "https://genai-chatbot-five.vercel.app/",
       githubUrl: "https://github.com/Aarnavanand/genai-chatbot",
     },
    {
      title: "Text Analytics Tool",
      description: "NLP toolkit that turns unstructured text into useful signals through classification and analysis.",
      image: "/text-analytics.png",
      tags: ["Python", "Streamlit", "Scikit-learn", "PyTorch"],
      demoUrl: "#",
      githubUrl: "https://github.com/Aarnavanand/text-analytics",
    },
    {
      title: "Image Classification",
      description: "Image classification pipeline built with PyTorch and ResNet-18, with experiment tracking through ClearML.",
      image: "/imgclassification.png",
      tags: ["Python", "pytorch", "clearml"],
      demoUrl: "#",
      githubUrl: "https://github.com/Aarnavanand/image-classification-ML",
    },
  ],
};

export function ProjectsSection() {
  const categories = useMemo(() => Object.keys(projectCategories), []);

  return (
    <section id="projects" className="scroll-mt-20 py-24">
      <motion.div
        className="space-y-16"
        initial="hidden"
        whileInView="visible"
        variants={sharedAnimationVariants.containerVariants}
      >
        <div className="space-y-6 text-center">
          <div className="inline-flex items-center justify-center gap-3">
            <div className="h-px w-8 bg-gradient-to-r from-transparent to-primary" />
            <Globe className="h-5 w-5 text-primary" />
            <span className="text-sm font-semibold text-primary tracking-widest">Selected work</span>
            <div className="h-px w-8 bg-gradient-to-l from-transparent to-primary" />
          </div>
          <h2 className="text-5xl font-bold tracking-tight text-white md:text-7xl">Selected work</h2>
          <p className="mx-auto max-w-3xl text-lg leading-relaxed font-light text-slate-100">
            A selection of projects built to solve practical problems, explain complex ideas, and give users a clear path through the product.
          </p>
        </div>

        {categories.map((category, categoryIndex) => {
          const projects = projectCategories[category];
          const Icon = categoryIcons[category] || Globe;

          return (
            <div key={category} className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Icon className="h-5 w-5 shrink-0 text-primary" />
                  <h3 className="text-2xl font-bold text-white">{category}</h3>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    className={`projects-prev-${categoryIndex} flex size-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 p-2 text-white/80 backdrop-blur-md transition-colors hover:border-primary/50 hover:bg-primary/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`}
                    aria-label={`Previous ${category} project`}
                  >
                    <ChevronLeft aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={`projects-next-${categoryIndex} flex size-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 p-2 text-white/80 backdrop-blur-md transition-colors hover:border-primary/50 hover:bg-primary/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`}
                    aria-label={`Next ${category} project`}
                  >
                    <ChevronRight aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="relative px-1 sm:px-10">
                <Swiper
                  modules={[Navigation, Pagination]}
                  navigation={{
                    prevEl: `.projects-prev-${categoryIndex}`,
                    nextEl: `.projects-next-${categoryIndex}`,
                  }}
                  pagination={{ clickable: true }}
                  spaceBetween={24}
                  slidesPerView={1}
                  breakpoints={{
                    768: { slidesPerView: 2 },
                    1024: { slidesPerView: 3 },
                  }}
                  className="projects-swiper overflow-visible pb-16 [&_.swiper-pagination]:!bottom-2 [&_.swiper-pagination]:!top-auto [&_.swiper-pagination]:translate-y-10"
                >
                  {projects.map((project, projectIndex) => (
                    <SwiperSlide key={`${project.title}-${projectIndex}`} className="!h-auto">
                    <motion.div className="h-full" variants={sharedAnimationVariants.cardVariants}>
                      <Card className="group relative flex h-full min-h-[510px] flex-col overflow-hidden glass-effect-premium shadow-premium-md hover-lift border-primary/5">
                        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                        <div className="relative flex h-full flex-col">
                          <div className="aspect-video w-full shrink-0 overflow-hidden bg-background/30">
                            <img
                              src={project.image}
                              alt={project.title}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </div>
                          <div className="flex flex-grow flex-col gap-4 border-t border-white/10 p-6">
                            <div className="flex flex-grow flex-col gap-2">
                              <h3 className="text-lg font-semibold text-white transition-colors group-hover:text-primary">{project.title}</h3>
                              <p className="text-sm leading-relaxed text-slate-100">{project.description}</p>
                            </div>
                            <div className="flex flex-col gap-4 pt-2">
                              <div className="flex flex-wrap gap-2">
                                {project.tags.map((tag) => (
                                  <Badge key={tag} variant="secondary" className="text-xs">
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                              <div className="flex gap-3 pt-2">
                                {project.demoUrl.trim() && project.demoUrl.trim() !== "#" && (
                                  <Button size="sm" asChild className="flex-1">
                                    <a
                                      href={project.demoUrl.trim()}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      aria-label={`${project.title} live demo`}
                                    >
                                      <ExternalLink data-icon="inline-start" />
                                      Demo
                                    </a>
                                  </Button>
                                )}
                                {project.githubUrl.trim() && project.githubUrl.trim() !== "#" && (
                                  <Button size="sm" variant="outline" asChild className="flex-1">
                                    <a
                                      href={project.githubUrl.trim()}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      aria-label={`${project.title} source code`}
                                    >
                                      <Github data-icon="inline-start" />
                                      Code
                                    </a>
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  </SwiperSlide>
                ))}
                </Swiper>
              </div>
            </div>
          );
        })}
      </motion.div>
    </section>
  );
}
