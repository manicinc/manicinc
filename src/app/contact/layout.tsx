// The page is a client component, so its metadata lives here.
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { pageMetadata } from '@/lib/pageMetadata';

export const metadata: Metadata = pageMetadata({
    path: '/contact',
    title: 'Contact',
    description: 'Email team@manic.agency or use the contact form to start a project with Manic Agency, ask about our work or join us on Discord.',
});

export default function Layout({ children }: { children: ReactNode }) {
    return children;
}
