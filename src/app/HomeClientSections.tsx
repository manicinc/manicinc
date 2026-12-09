'use client';

// Next 15 allows `ssr: false` in next/dynamic only inside Client Components,
// so the home page's client-only sections are declared here.
import dynamic from 'next/dynamic';
import type { ContactSectionProps } from '@/components/ContactSection';
import type { NewsletterSectionProps } from '@/components/NewsletterSection';

export const Services = dynamic(() => import('@/components/Services/Services'), {
    ssr: false,
    loading: () => null
});

export const Intro = dynamic(() => import('@/components/Intro/Intro'), {
    ssr: false,
    loading: () => null
});

// Lazy load below-fold components for better performance
export const ContactSection = dynamic<ContactSectionProps>(
    () => import('@/components/ContactSection').then((mod) => mod.default),
    {
        ssr: false,
        loading: () => <div className="skeleton h-96" />,
    }
);

export const NewsletterSection = dynamic<NewsletterSectionProps>(
    () => import('@/components/NewsletterSection').then((mod) => mod.default),
    {
        ssr: false,
        loading: () => <div className="skeleton h-64" />,
    }
);

export const EnhancedTracking = dynamic(() => import('@/components/EnhancedTracking'), {
    ssr: false,
    loading: () => null
});
