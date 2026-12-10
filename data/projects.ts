export type Project = {
  name: string;
  category: string;
  summary: string;
  problem: string;
  result: string;
  stack: string[];
  demoUrl?: string;
  codeUrl?: string;
  image?: string;
};

export function projectAnchorId(name: string) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `project-${slug}`;
}

export const featuredProjects: Project[] = [
  {
    name: 'TenderLens',
    category: 'AI · PROCUREMENT',
    summary: 'A clearer way to discover and evaluate relevant tenders.',
    problem: 'Public tender information can be difficult to scan and compare.',
    result: 'Brings tender discovery and evaluation into one focused workflow.',
    stack: ['Next.js', 'TypeScript', 'AI'],
  },
  {
    name: 'Volant',
    category: 'AGENCY · PRODUCT',
    summary: 'A technology agency focused on building useful digital products.',
    problem: 'Early-stage teams need a reliable partner to turn ideas into software.',
    result: 'Volant Technology Agency helps teams move from concept to launch.',
    stack: ['React', 'Next.js', 'Node.js'],
  },
  {
    name: 'Algorithm Visualizer',
    category: 'LEARNING · INTERACTIVE',
    summary: 'An interactive way to see algorithms work, one step at a time.',
    problem: 'Abstract algorithm concepts are easier to learn when they can be seen.',
    result: 'Turns algorithm execution into approachable visual demonstrations.',
    stack: ['React', 'TypeScript', 'Tailwind CSS', 'Framer Motion'],
    demoUrl: 'https://visual-algorithm-lab.vercel.app/',
    image: '/Algorithm-Visualizer.png',
  },
  {
    name: 'Skoolmate ERP',
    category: 'EDTECH · ERP',
    summary: 'A school-focused ERP for bringing day-to-day operations together.',
    problem: 'School operations and resource tracking can be spread across tools.',
    result: 'A single system for managing and tracking school resources.',
    stack: ['Next.js', 'PostgreSQL', 'Tailwind CSS'],
    demoUrl: 'https://skoolmate.vercel.app/',
    image: '/ERPv1.jpg',
  },
];

export const moreProjects: Project[] = [
  {
    name: 'IWRS',
    category: 'RESEARCH',
    summary: 'Interactive Web Randomization System.',
    problem: 'Research studies need a consistent way to randomize participants.',
    result: 'A browser-based workflow for interactive randomization.',
    stack: ['Next.js', 'MongoDB', 'Tailwind CSS'],
    demoUrl: 'https://interactive-web-randomization-system.vercel.app/',
    image: '/IWRSv1.png',
  },
  {
    name: 'CommandPal',
    category: 'GENERATIVE AI',
    summary: 'Turns natural-language requests into terminal command suggestions.',
    problem: 'Remembering the right command syntax can slow down common tasks.',
    result: 'A chat-style interface for exploring command suggestions.',
    stack: ['Next.js', 'TypeScript', 'Gemini API'],
    demoUrl: 'https://command-pal.vercel.app/',
    image: '/commandpal.png',
  },
  {
    name: 'Meddy Buddy',
    category: 'MACHINE LEARNING',
    summary: 'A medicine recommendation project built with Python tools.',
    problem: 'Finding alternatives to a known medicine can be confusing.',
    result: 'Explores medicine alternatives using a data-driven workflow.',
    stack: ['Python', 'Streamlit', 'scikit-learn'],
    demoUrl: 'https://medi-buddy.streamlit.app/',
    image: '/meddypuddy.png',
  },
  {
    name: 'Movie Recommendation System',
    category: 'MACHINE LEARNING',
    summary: 'A collaborative-filtering movie recommendation demo.',
    problem: 'Large movie catalogs make it hard to choose what to watch.',
    result: 'Suggests movies based on user input and collaborative filtering.',
    stack: ['Python', 'Streamlit', 'SciPy'],
    demoUrl: 'https://arnavanand.streamlit.app/',
    image: '/movie.png',
  },
  {
    name: 'Text Analytics Tool',
    category: 'NLP',
    summary: 'A small toolkit for exploring text data with NLP techniques.',
    problem: 'Unstructured text needs processing before its patterns are useful.',
    result: 'Applies NLP and machine-learning techniques to text collections.',
    stack: ['Python', 'Streamlit', 'PyTorch'],
    codeUrl: 'https://github.com/Aarnavanand/text-analytics',
    image: '/text-analytics.png',
  },
  {
    name: 'Image Classification',
    category: 'COMPUTER VISION',
    summary: 'An image classification pipeline using a ResNet-18 model.',
    problem: 'Image collections need a repeatable way to categorize visual data.',
    result: 'Demonstrates an image classification workflow in PyTorch.',
    stack: ['Python', 'PyTorch', 'ClearML'],
    codeUrl: 'https://github.com/Aarnavanand/image-classification-ML',
    image: '/imgclassification.png',
  },
];
