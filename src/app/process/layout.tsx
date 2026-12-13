// The page is a client component, so its metadata lives here.
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { pageMetadata } from '@/lib/pageMetadata';

export const metadata: Metadata = pageMetadata({
    path: '/process',
    title: 'Process',
    description: 'How Manic Agency runs a project in seven phases: discovery, strategy, design and prototyping, engineering, testing, deployment and iteration.',
});

export default function Layout({ children }: { children: ReactNode }) {
    return children;
}
