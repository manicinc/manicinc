// src/components/SEO/OrganizationSchema.tsx
// Only facts the site itself states: name, logo, contact email (the contact
// page), founders (the team page) and the profiles linked in the footer. No
// street address, map position or opening hours: the studio works remotely.
import { SITE_URL } from '@/lib/pageMetadata';

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;

export default function OrganizationSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    "name": "Manic Agency",
    "legalName": "Manic Agency LLC",
    "url": SITE_URL,
    "logo": `${SITE_URL}/logo-transparent.png`,
    "description": "Manic Agency designs and builds AI software, apps and websites.",
    "email": "team@manic.agency",
    "founder": [
      { "@type": "Person", "name": "Johnny Dunn" },
      { "@type": "Person", "name": "Nathan Franc" }
    ],
    "sameAs": [
      "https://github.com/manicinc",
      "https://x.com/manicagency",
      "https://www.linkedin.com/company/manic-agency-llc/",
      "https://instagram.com/manic.agency"
    ],
    "contactPoint": {
      "@type": "ContactPoint",
      "contactType": "customer support",
      "email": "team@manic.agency",
      "url": `${SITE_URL}/contact`
    },
    "knowsAbout": [
      "Artificial intelligence",
      "Web development",
      "Open source software",
      "Product design"
    ]
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
