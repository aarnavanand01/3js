import type { Metadata, Viewport } from 'next';
import '@/styles/globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { Inter, Space_Grotesk } from 'next/font/google';

const displayFont = Space_Grotesk({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
const bodyFont = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://aarnavanand.dev'),
  title: {
    default: 'Aarnav Anand | Full Stack Developer',
    template: '%s | Aarnav Anand',
  },
  description:
    'Aarnav Anand is a full stack developer and software engineer building reliable web products with Next.js, React, TypeScript, and practical backend architecture.',
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  keywords: [
    'full-stack developer',
    'MERN stack',
    'Next.js',
    'React',
    'Node.js',
    'portfolio',
    'web development',
  ],
  authors: [{ name: 'Aarnav Anand' }],
  creator: 'Aarnav Anand',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://aarnavanand.dev',
    title: 'Aarnav Anand | Full Stack Developer',
    description:
      'Aarnav Anand is a full stack developer and software engineer building reliable web products with Next.js, React, TypeScript, and practical backend architecture.',
    siteName: 'Aarnav Anand Portfolio',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Aarnav Anand Portfolio',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aarnav Anand | Full Stack Developer',
    description:
      'Aarnav Anand is a full stack developer and software engineer building reliable web products with Next.js, React, TypeScript, and practical backend architecture.',
    images: ['/opengraph-image'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: '#0b0b1a',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className="scroll-smooth">
      <body className={`${displayFont.variable} ${bodyFont.variable}`}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          {children}
          <Toaster position="bottom-right" theme="dark" richColors />
        </ThemeProvider>
      </body>
    </html>
  );
}
