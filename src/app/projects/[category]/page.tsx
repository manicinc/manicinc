// src/app/projects/[category]/page.tsx

import React from 'react';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { getAllProjects, getProjectsByCategory } from '@/lib/getAllProjects';
import { Project } from '@/types/project';
import ProjectCategoryClient from './ProjectCategoryClient';
import { pageMetadata } from '@/lib/pageMetadata';
import BreadcrumbSchema from '@/components/SEO/BreadcrumbSchema';

// Interface for the props this page component receives
interface ProjectCategoryPageProps {
    params: Promise<{
        category: string;
    }>;
}

// Optional: generateStaticParams to pre-build pages
export async function generateStaticParams() {
    const projects = getAllProjects();
    const categories = new Set(projects.map(p => p.category).filter(Boolean));
    return Array.from(categories).map(category => ({
        category: category,
    }));
}

const CATEGORY_COPY: Record<string, { title: string; description: string }> = {
    ai: { title: 'AI projects', description: 'AI products built by Manic Agency: domain sales intelligence, live market terminals and a control plane for autonomous agents.' },
    tools: { title: 'Developer tools', description: 'Developer tools from Manic Agency: MagicLogger, a styled logger for Node.js and browsers, and PortaPack, which bundles a site into one HTML file.' },
};

export async function generateMetadata({ params }: ProjectCategoryPageProps): Promise<Metadata> {
    const { category } = await params;
    const name = category.replace(/-/g, ' ');
    const copy = CATEGORY_COPY[category.toLowerCase()] || { title: `${name.charAt(0).toUpperCase()}${name.slice(1)} projects`, description: `${name.charAt(0).toUpperCase()}${name.slice(1)} projects designed and built by Manic Agency, with live links and write-ups.` };
    return pageMetadata({ path: `/projects/${category}`, title: copy.title, description: copy.description });
}

// Main Page Component (Server Component)
export default async function ProjectCategoryPage({ params }: ProjectCategoryPageProps) {
    const { category } = await params;
    
    // Fetch data inside the page component using the category from params
    const projectsInCategory: Project[] = await getProjectsByCategory(category);

    if (!projectsInCategory || projectsInCategory.length === 0) {
        console.warn(`No projects found for category: ${category}`);
    }

    // Pass data to client component
    const name = category.replace(/-/g, ' ');
    return (
        <>
            <BreadcrumbSchema items={[{ name: 'Home', url: '/' }, { name: 'Projects', url: '/projects' }, { name: name.charAt(0).toUpperCase() + name.slice(1), url: `/projects/${category}` }]} />
            <ProjectCategoryClient
                category={category}
                projects={projectsInCategory}
            />
        </>
    );
}