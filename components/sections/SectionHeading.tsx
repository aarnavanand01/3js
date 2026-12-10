import type { ReactNode } from 'react';
import { chapters } from '@/lib/chapters';

type SectionHeadingProps = {
  chapterId: string;
  eyebrow: string;
  title: ReactNode;
  description?: string;
  className?: string;
};

export function SectionHeading({ chapterId, eyebrow, title, description, className }: SectionHeadingProps) {
  const chapterIndex = chapters.findIndex(({ id }) => id === chapterId);
  if (chapterIndex < 0) throw new Error(`Section heading refers to unknown chapter "${chapterId}".`);

  return (
    <header className={`section-heading${className ? ` ${className}` : ''}`}>
      <p className="eyebrow">{String(chapterIndex + 1).padStart(2, '0')} — {eyebrow}</p>
      <h2>{title}</h2>
      {description && <p className="section-description">{description}</p>}
    </header>
  );
}
