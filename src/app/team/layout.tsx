// The page is a client component, so its metadata lives here.
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { pageMetadata } from '@/lib/pageMetadata';
import BreadcrumbSchema from '@/components/SEO/BreadcrumbSchema';

export const metadata: Metadata = pageMetadata({
    path: '/team',
    title: 'Team',
    description: 'Meet the Manic Agency team: co-founders Johnny Dunn (engineering) and Nathan Franc (design), with the engineers and marketers who build with them.',
});

export default function Layout({ children }: { children: ReactNode }) {
    return (
        <>
            <BreadcrumbSchema items={[{ name: 'Home', url: '/' }, { name: 'Team', url: '/team' }]} />
            {children}
        </>
    );
}
