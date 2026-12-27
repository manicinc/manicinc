// src/app/open-source/page.tsx
import type { Metadata } from 'next';
import OpenSourcePageClient, { type OpenSourceSnapshot } from './OpenSourcePageClient';
import BreadcrumbSchema from '@/components/SEO/BreadcrumbSchema';
import { pageMetadata } from '@/lib/pageMetadata';
import snapshotData from '@/data/opensource-snapshot.json';

export const metadata: Metadata = pageMetadata({
  path: '/open-source',
  title: 'Open Source Software & Developer Tools',
  description:
    'We publish and maintain open-source TypeScript, JavaScript, and developer tools under Manic Agency LLC, and contribute upstream to open-source AI runtimes.',
});

export default function OpenSourcePage() {
  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: 'Home', url: '/' },
          { name: 'Open Source', url: '/open-source' },
        ]}
      />
      <OpenSourcePageClient initialSnapshot={snapshotData as OpenSourceSnapshot} />
    </>
  );
}
