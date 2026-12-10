export type ExperienceIcon =
  | 'education'
  | 'leadership'
  | 'founder'
  | 'award'
  | 'workshop'
  | 'certifications';

export type ExperienceMilestone = {
  title: string;
  org: string;
  date: string;
  description: string;
  icon: ExperienceIcon;
  link?: string;
};

export const experienceMilestones: ExperienceMilestone[] = [
  {
    title: 'B.Tech Computer Science & Engineering',
    org: 'SRMIST NCR',
    date: '2023–2027',
    description: 'Studying Computer Science and Engineering at SRMIST NCR.',
    icon: 'education',
  },
  {
    title: 'Technical Lead',
    org: 'TEDx SRMIST',
    date: 'Present',
    description: 'Leading a team of 10+ engineers.',
    icon: 'leadership',
  },
  {
    title: 'Founder',
    org: 'Volant Technology Agency',
    date: 'Present',
    description: 'Building a technology agency around thoughtful, practical digital products.',
    icon: 'founder',
  },
  {
    title: 'Ideathon Winner',
    org: "SRM Engineer's Day",
    date: '2023',
    description: "Recognized at the Engineer's Day ideathon at SRM University.",
    icon: 'award',
  },
  {
    title: 'Web3 Workshop',
    org: 'IIT Delhi',
    date: '2024',
    description: 'Attended a Web3 workshop hosted at IIT Delhi.',
    icon: 'workshop',
  },
  {
    title: 'Certifications',
    org: 'HackerRank · Udemy · Google',
    date: '2024–2025',
    description: 'Frontend (ReactJs), Full Stack Web Development, Python, and Gen-AI credentials.',
    icon: 'certifications',
    link: 'https://www.linkedin.com/in/aarnav-anand-aa163728a/details/certifications/',
  },
];
