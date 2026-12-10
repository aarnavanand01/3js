'use client';

import type { ReactNode } from 'react';
import { SmoothScroll } from '@/components/SmoothScroll';

export default function SpaceExperience({ children }: { children: ReactNode }) {
  return <SmoothScroll>{children}</SmoothScroll>;
}
