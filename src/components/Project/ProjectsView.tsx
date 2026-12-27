// src/components/ProjectsView.tsx
// V3 - Incorporating Compression

"use client";

import React from 'react';
import Link from 'next/link';
import ProjectGrid from '@/components/Project/ProjectGrid'; // Ensure path is correct
import ProjectCarousel from '@/components/Project/ProjectCarousel'; // Ensure path is correct
import { Project } from '@/types/project'; // Ensure path is correct
import { OrnateDividerSVG, AbstractNetworkSVG } from '@/components/Icons'; // Ensure path is correct
// import { Nav } from '@/components/Nav'; // Uncomment if needed

interface ProjectsViewProps {
    allProjects: Project[];
    featuredProjects: Project[];
    categories: string[];
}

export default function ProjectsView({
    allProjects = [],
    featuredProjects = [],
    categories = []
}: ProjectsViewProps) {

    const hasFeatured = featuredProjects && featuredProjects.length > 0;
    const hasProjects = allProjects && allProjects.length > 0;

    return (
        <>
            {/* Optional Navigation */}
            {/* <div className="nav-wrapper"><Nav /></div> */}

            <div className="projects-page-wrapper">

                {/* Background elements */}
                <div className="fixed-bg-elements">
                    {/* <AbstractNetworkSVG className="bg-svg-1"/> */}
                    <div className="bg-glow glow-1"></div>
                    <div className="bg-glow glow-2"></div>
                    <div className="noise-overlay-page"></div>
                </div>

                {/* Hero section */}
                <section className="projects-hero-section">
                    <div className="container mx-auto max-w-4xl px-4 sm:px-6 relative z-10">
                        <div className="text-center">
                            <h1 className="projects-title">
                                Projects &amp; Shipped Systems<span className="accent-dot">.</span>
                            </h1>
                            <p className="projects-lead">
                                Products we run in production, client builds, and the open-source tools behind them. Each page links to the live product and, where it is public, the source.
                            </p>
                            <div className="projects-hero-actions">
                                <Link prefetch={false} href="/contact" className="projects-cta-primary">Start a Project <span aria-hidden="true">↗</span></Link>
                                <Link prefetch={false} href="/open-source" className="projects-cta-secondary">Browse Open Source <span aria-hidden="true">→</span></Link>
                            </div>
                        </div>
                    </div>
                </section>

                <OrnateDividerSVG className="divider-color"/>

                {/* Featured Projects Carousel Section */}
                {hasFeatured ? (
                    <section className="featured-projects-section">
                        <div className="mx-auto w-full max-w-[1100px] px-4 sm:px-6">
                            <h2 className="section-title featured-title">
                                <span>Featured projects</span>
                            </h2>
                            <ProjectCarousel projects={featuredProjects} />
                        </div>
                    </section>
                ) : (
                    null
                )}

                <OrnateDividerSVG className="divider-color"/>

                {/* All Projects Grid Section */}
                {hasProjects ? (
                    <section className="all-projects-section">
                        <div className="mx-auto w-full max-w-[1520px] px-4 sm:px-6">
                            <h2 className="section-title all-projects-title">
                                All projects
                            </h2>
                            <ProjectGrid projects={allProjects} categories={categories} />
                        </div>
                    </section>
                ) : (
                     <p className="no-items-notice">No projects to show.</p>
                )}

                {/* Reduced bottom padding */}
                <div className="pb-8 md:pb-12"></div>

            </div>

            {/* Global Styles specific to this page view */}
            <style jsx global>{`
             
            `}</style>
        </>
    );
}