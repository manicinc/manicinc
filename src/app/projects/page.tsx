// src/app/projects/page.tsx
// V2 - CORRECTED: Server Component for the main project listing page

import React from 'react';
import type { Metadata } from 'next';

// Import your actual data fetching functions
// Only need functions that get *all* data for the listing view
import { getAllProjects, getFeaturedProjects, getProjectCategories } from '@/lib/getAllProjects';
import { Project } from '@/types/project';
import { getUniqueItems } from '@/lib/getUniqueItems';

// Import the Client Component that handles display
import ProjectsView from '@/components/Project/ProjectsView'; // Ensure path is correct
import { pageMetadata } from '@/lib/pageMetadata';
import BreadcrumbSchema from '@/components/SEO/BreadcrumbSchema';

// SEO Metadata for Projects Page
export const metadata: Metadata = pageMetadata({ path: "/projects", title: "Projects", description: "AI products, developer tools and web apps designed and built by Manic Agency, with live links, write-ups and open source code." });

// --- Page Component (Server Component) ---
// This fetches ALL data needed for the ProjectsView client component
export default async function ProjectsPage() {

    let allProjects: Project[] = [];
    let featuredProjects: Project[] = [];
    let categories: string[] = [];

    try {
        // Fetch all data needed for the view
        // These promises can run in parallel
        [allProjects, featuredProjects, categories] = await Promise.all([
            getAllProjects(),
            getFeaturedProjects(5), // Get up to 5 featured
            getProjectCategories()
        ]);

    } catch (error) {
        console.error("Error fetching data for /projects page (server-side):", error);
        // Handle error appropriately, maybe pass an error flag to ProjectsView
        // Or return a dedicated error component from here
    }

    // Render the Client Component and pass the fetched data down as props
    return (
      <>
      <BreadcrumbSchema items={[{ name: 'Home', url: '/' }, { name: 'Projects', url: '/projects' }]} />
      <ProjectsView
        allProjects={allProjects}
        featuredProjects={featuredProjects}
        categories={categories}
      />
      </>
    );
}