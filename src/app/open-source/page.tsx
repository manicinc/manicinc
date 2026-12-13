// src/app/open-source/page.tsx
import type { Metadata } from 'next';
import OpenSourcePageClient from './OpenSourcePageClient';
import { pageMetadata } from '@/lib/pageMetadata';

// SEO Metadata for Open Source Page
export const metadata: Metadata = pageMetadata({ path: "/open-source", title: "Open source", description: "Open source projects from Manic Agency: the tools and libraries we publish and maintain, with a link to each repository on GitHub." });

// Server Component
export default function OpenSourcePage() {
    return <OpenSourcePageClient />;
} 