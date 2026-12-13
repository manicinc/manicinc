// src/components/SEO/ProjectSchema.tsx
// A project page describes a piece of work: CreativeWork, with the live site
// and the repository as sameAs. No invented version, price or licence.
import { Project } from '@/types/project';
import { absoluteUrl, ogImagePath } from '@/lib/pageMetadata';
import { ORGANIZATION_ID } from './OrganizationSchema';

export default function ProjectSchema({ project }: { project: Project }) {
  const pageUrl = absoluteUrl(`/projects/${project.category}/${project.slug}`);
  const image = project.image || project.images?.[0];
  const sameAs = [project.link, project.github].filter((u): u is string => typeof u === 'string' && /^https?:\/\//.test(u));
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    "@id": `${pageUrl}#work`,
    "name": project.title,
    "description": project.description,
    "url": pageUrl,
    "mainEntityOfPage": pageUrl,
    "creator": { "@id": ORGANIZATION_ID, "@type": "Organization", "name": "Manic Agency" },
    "inLanguage": "en-US",
  };
  if (image) schema.image = absoluteUrl(ogImagePath(image));
  if (project.date) schema.dateCreated = project.date;
  if (project.modifiedDate) schema.dateModified = project.modifiedDate;
  if (sameAs.length) schema.sameAs = sameAs;
  if (project.tags?.length) schema.keywords = project.tags.join(', ');

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
