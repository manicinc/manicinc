// src/app/blog/page.tsx
import React, { Suspense } from 'react';
import BlogListClient from './BlogListClient'; // Import Client Component
import { getAllPosts } from '@/lib/getAllPosts'; // Adjust path if needed
import BlogAnalytics from '@/components/BlogAnalytics'; // Analytics tracking
import EnhancedTracking from '@/components/EnhancedTracking'; // Element tracking
import BlogNewsletterWrapper from '@/components/BlogNewsletterProvider'; // Newsletter with modal
import BlogNewsletterSection from '@/components/BlogNewsletterSection'; // Newsletter signup
import type { Metadata } from 'next';
import "@/app/styles/blogs.css"; // Import modularized blog styles
import { pageMetadata } from '@/lib/pageMetadata';
import BreadcrumbSchema from '@/components/SEO/BreadcrumbSchema';

// Static Metadata for the main blog index
export const metadata: Metadata = pageMetadata({ path: "/blog", title: "Blog", description: "Research, tutorials and essays from Manic Agency on AI engineering, language models, developer tools and building software." });

// Loading Fallback Component
function LoadingFallback() {
    return <div className="loading-fallback">Loading Chronicles...</div>;
}

// Page component NO LONGER needs searchParams prop
export default function BlogIndexPage() {
    // Fetch all posts on the server
    const posts = getAllPosts();

    // No need to process searchParams here

    return (
        <BlogNewsletterWrapper>
            <BreadcrumbSchema items={[{ name: 'Home', url: '/' }, { name: 'Blog', url: '/blog' }]} />
            <div className="blog-scope">
                {/* Analytics tracking for blog listing */}
                <BlogAnalytics postType="list" />
                <EnhancedTracking enableElementTracking pageType="blog" />
                
                <main className="blog-main-content-area">
                    <div className="blog-list-main-container">
                        <header className="blog-list-page-header">
                            {/* Use metadata title, but keep h1 for semantics */}
                            <h1 className="blog-list-title">Chronicles from the Looking Glass</h1>
                            {/* <p className="blog-list-subtitle">Discpatches, Discoveries, and Coded Visions</p> */}
                        </header>

                        {/* Suspense boundary is still good practice for client components */}
                        <Suspense fallback={<LoadingFallback />}>
                            {/* Pass ONLY initialPosts */}
                            <BlogListClient initialPosts={posts} />
                        </Suspense>
                    </div>
                    
                    {/* Newsletter signup for blog */}
                    <BlogNewsletterSection 
                        variant="blog" 
                        background="accent"
                        className="mt-16"
                    />
                </main>
            </div>
        </BlogNewsletterWrapper>
    );
}