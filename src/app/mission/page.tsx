// src/app/mission/page.tsx
import type { Metadata } from 'next';
import MissionPageClient from './MissionPageClient';
import { pageMetadata } from '@/lib/pageMetadata';

// SEO Metadata for Mission Page
export const metadata: Metadata = pageMetadata({ path: "/mission", title: "Mission", description: "Why Manic Agency exists and how it works: an experimental creative development and design studio building AI software, apps and websites." });

// Server Component
export default function MissionPage() {
    return <MissionPageClient />;
}