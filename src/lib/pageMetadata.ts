// One place that builds each page's title, description, canonical address and
// social cards, so every page has its own canonical and og:url and no title
// carries the site name twice.
import type { Metadata } from 'next';

export const SITE_NAME = 'Manic Agency';
export const SITE_URL = 'https://manic.agency';
export const TWITTER_HANDLE = '@manicagency';
export const DEFAULT_OG_IMAGE = '/og-default.webp';
const TITLE_SUFFIX = ` | ${SITE_NAME}`;
const MAX_TITLE = 60;

/** A site-relative image path with exactly one leading slash; social sites cannot draw SVG, so SVG falls back to the default card. */
export function ogImagePath(image?: string | null): string {
  if (!image) return DEFAULT_OG_IMAGE;
  if (/\.svg(\?|$)/i.test(image)) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//.test(image)) return image;
  return '/' + image.replace(/^\/+/, '');
}

/** Absolute URL for structured data. */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return SITE_URL + '/' + path.replace(/^\/+/, '');
}

/** The title shown in the tab: "<title> | Manic Agency", or the title alone when that would run past 60 characters. */
export function fullTitle(title: string): string {
  return title.length + TITLE_SUFFIX.length <= MAX_TITLE ? title + TITLE_SUFFIX : title;
}

type PageMetadataOptions = {
  path: string;
  title: string;
  description: string;
  image?: string | null;
  imageAlt?: string;
  type?: 'website' | 'article';
  /** Use the title exactly as given (the home page). */
  absoluteTitle?: boolean;
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  tags?: string[];
};

export function pageMetadata(o: PageMetadataOptions): Metadata {
  const shown = o.absoluteTitle ? o.title : fullTitle(o.title);
  const image = ogImagePath(o.image);
  return {
    title: { absolute: shown },
    description: o.description,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    alternates: { canonical: o.path },
    openGraph: {
      type: o.type || 'website',
      url: o.path,
      siteName: SITE_NAME,
      locale: 'en_US',
      title: shown,
      description: o.description,
      images: [{ url: image, width: 1200, height: 630, alt: o.imageAlt || shown }],
      ...(o.type === 'article'
        ? { publishedTime: o.publishedTime, modifiedTime: o.modifiedTime, authors: o.authors, tags: o.tags }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      site: TWITTER_HANDLE,
      creator: TWITTER_HANDLE,
      title: shown,
      description: o.description,
      images: [image],
    },
  };
}

/** Search results show about 160 characters; cut longer text at a word boundary with an ellipsis. */
export function clampDescription(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:.-]+$/, '') + '…';
}

/** Defaults every page inherits; each page sets its own title, description, canonical and cards with pageMetadata. */
export const rootMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { template: `%s${TITLE_SUFFIX}`, default: SITE_NAME },
  description: 'We design, ship, and run production AI systems, live data terminals, and web and mobile software.',
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  formatDetection: { email: false, address: false, telephone: false },
  openGraph: { siteName: SITE_NAME, locale: 'en_US', type: 'website', images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: SITE_NAME }] },
  twitter: { card: 'summary_large_image', site: TWITTER_HANDLE, creator: TWITTER_HANDLE, images: [DEFAULT_OG_IMAGE] },
  icons: { icon: '/favicon.ico', shortcut: '/favicon-16x16.png', apple: '/apple-touch-icon.png' },
};
