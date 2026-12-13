// src/components/SEO/WebSiteSchema.tsx
import { SITE_URL } from '@/lib/pageMetadata';
import { ORGANIZATION_ID } from './OrganizationSchema';

export default function WebSiteSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    "name": "Manic Agency",
    "url": SITE_URL,
    "description": "Manic Agency designs and builds AI software, apps and websites.",
    "publisher": { "@id": ORGANIZATION_ID },
    "inLanguage": "en-US"
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
