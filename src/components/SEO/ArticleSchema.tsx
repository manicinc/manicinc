// src/components/SEO/ArticleSchema.tsx

import { BlogPostExtended } from '@/types/blog';
import { absoluteUrl, ogImagePath, SITE_URL } from '@/lib/pageMetadata';
import { ORGANIZATION_ID } from './OrganizationSchema';

interface ArticleSchemaProps {
  post: BlogPostExtended;
  url: string;
}

export default function ArticleSchema({ post, url }: ArticleSchemaProps) {
  const isSynthetic = (post.category || '').toLowerCase() === 'synthetic';
  const namedPerson =
    post.author?.name && !/^Manic Agen/i.test(post.author.name)
      ? post.author.name
      : isSynthetic
        ? null
        : 'Johnny Dunn';

  const schema = {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": post.title,
    "description": post.excerpt || post.description,
    "image": post.image ? absoluteUrl(ogImagePath(post.image)) : undefined,
    "datePublished": post.date ? new Date(post.date).toISOString() : undefined,
    "dateModified": post.lastModified ? new Date(post.lastModified).toISOString() : post.date ? new Date(post.date).toISOString() : undefined,
    "author": namedPerson
      ? {
          "@type": "Person",
          "name": namedPerson,
          "url": post.author?.githubUsername ? `https://github.com/${post.author.githubUsername}` : `${SITE_URL}/team`
        }
      : { "@id": ORGANIZATION_ID, "@type": "Organization", "name": "Manic Agency" },
    "publisher": {
      "@id": ORGANIZATION_ID,
      "@type": "Organization",
      "name": "Manic Agency",
      "logo": { "@type": "ImageObject", "url": `${SITE_URL}/logo-transparent.png` }
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": absoluteUrl(url)
    },
    "articleSection": post.category?.replace(/-/g, ' '),
    "keywords": post.tags?.join(', '),
    "wordCount": post.content ? post.content.split(/\s+/).length : undefined,
    "timeRequired": post.readingTime ? `PT${post.readingTime}M` : undefined,
    "inLanguage": "en-US",
    "isAccessibleForFree": true
  };

  // Remove undefined values
  Object.keys(schema).forEach(key => 
    schema[key as keyof typeof schema] === undefined && delete schema[key as keyof typeof schema]
  );

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

