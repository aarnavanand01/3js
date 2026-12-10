import { Portfolio } from '@/components/Portfolio';

const personStructuredData = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: 'Aarnav Anand',
  url: 'https://aarnavanand.dev',
  jobTitle: 'Full Stack Developer',
  sameAs: [
    'https://github.com/Aarnavanand',
    'https://www.linkedin.com/in/aarnav-anand-aa163728a/',
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personStructuredData) }}
      />
      <Portfolio />
    </>
  );
}
