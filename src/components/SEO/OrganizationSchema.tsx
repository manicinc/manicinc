// src/components/SEO/OrganizationSchema.tsx
// Only facts the site itself states: name, logo, contact details (the contact
// page), founders (the team page) and the profiles linked in the footer. No map
// position or opening hours: the studio works remotely.
import { SITE_URL } from '@/lib/pageMetadata';
import { company } from '@/lib/company';

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;

export default function OrganizationSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    "name": "Manic Agency",
    "legalName": company.legalName,
    "url": SITE_URL,
    "logo": `${SITE_URL}/logo-transparent.png`,
    "publishingPrinciples": `${SITE_URL}/editorial-policy`,
    "description": "We design, ship, and run production AI systems, live data terminals, and web and mobile software.",
    "email": company.email,
    "telephone": company.phoneE164,
    "address": {
      "@type": "PostalAddress",
      "streetAddress": company.street,
      "addressLocality": company.city,
      "addressRegion": company.region,
      "postalCode": company.postalCode,
      "addressCountry": company.country
    },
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
