// src/app/projects/[category]/[slug]/page.tsx
// V4 - CORRECTED: Server Component fetches data, passes to Client Component

import React from 'react';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { Project, TableOfContentsItem } from '@/types/project'; // Use updated type
import ProjectDetailClient from '@/components/Project/ProjectDetailClient'; // Import the Client Component
import BreadcrumbSchema from '@/components/SEO/BreadcrumbSchema'; // Breadcrumb structured data
import SoftwareApplicationSchema from '@/components/SEO/SoftwareApplicationSchema'; // Software schema
import RelatedContent from '@/components/RelatedContent'; // Related content component

// Import your actual data fetching functions from lib
import { getProjectBySlug, getAllProjectPaths, getRelatedProjects } from '@/lib/getAllProjects';
import { getRelatedPostsForProject } from '@/lib/getRelatedContent';
// NOTE: Assumes getProjectBySlug now correctly returns ProjectWithToc (includes TOC)
// based on the getAllProjects.ts code you provided.

interface PageProps {
  params: Promise<{
    category: string;
    slug: string;
  }>;
}

// --- SEO Metadata Generation ---
// (Using the function you provided, assuming getProjectBySlug works)
export async function generateMetadata(
  { params }: PageProps
): Promise<Metadata> {
  const { category, slug } = await params;
  const project = await getProjectBySlug(category, slug); // Fetch data needed for metadata

  if (!project) {
      // Optionally set metadata for not found page or redirect
      return { title: 'Project Not Found' };
  }

  const title = `${project.title} | Project Details`;
  const description = project.description || `Details for the project "${project.title}".`;
  // Ensure absolute URL for images - IMPORTANT for OG tags
  const imageUrl = project.image || (project.images && project.images[0]) || '/default-og-image.png'; // Add a default OG image path
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://manic.agency';
  const absoluteImageUrl = imageUrl.startsWith('http') ? imageUrl : `${siteUrl}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
  const pageUrl = `${siteUrl}/projects/${category}/${slug}`;

  return {
    title,
    description,
    keywords: project.tags ?? [],
    // parseTeam returns [] for a missing or invalid team, and [] is not nullish,
    // so test the length: a page with no team still names Manic Agency.
    authors: project.team?.length
      ? project.team.map((person) => ({ name: person.name, url: person.link }))
      : [{ name: 'Manic Agency' }],
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title,
      description,
      url: pageUrl,
      siteName: 'Manic Agency',
      images: [{ url: absoluteImageUrl, width: 1200, height: 630, alt: title }],
      type: 'article',
      publishedTime: project.date ? new Date(project.date).toISOString() : undefined,
      modifiedTime: project.modifiedDate ? new Date(project.modifiedDate).toISOString() : undefined,
      section: project.category,
      tags: project.tags,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [absoluteImageUrl],
      // creator: '@YourTwitterHandle', // Add your Twitter handle
    },
  };
}

// --- Static Param Generation ---
// (Using the function you provided)
export async function generateStaticParams() {
  // Make sure getAllProjectPaths is async if it needs to be
  const paths = await getAllProjectPaths();
  return paths;
}


// --- Page Component (Server Component) ---
export default async function ProjectDetailPage({ params }: PageProps) {
  const { category, slug } = await params;
  // Fetch the specific project data (including TOC via your helper)
  const project = await getProjectBySlug(category, slug);

  // Handle project not found
  if (!project) {
    notFound();
  }

  // Fetch related projects
  // Ensure getRelatedProjects correctly uses the fetched 'project' object
  const related = project ? await getRelatedProjects(project) : [];
  
  // Get related blog posts for internal linking
  const relatedPosts = getRelatedPostsForProject(project, 3);

  // **CRITICAL FIX:**
  // REMOVE all direct rendering JSX from here.
  // INSTEAD, render the Client Component and pass data as props.
  return (
    <>
      {/* Breadcrumb structured data for SEO */}
      <BreadcrumbSchema items={[
        { name: 'Home', url: '/' },
        { name: 'Projects', url: '/projects' },
        { name: project.category?.replace(/-/g, ' ') || 'Category', url: `/projects/${project.category}` },
        { name: project.title || 'Project', url: `/projects/${category}/${slug}` }
      ]} />
      
      {/* Software Application structured data for SEO */}
      <SoftwareApplicationSchema project={project} />
      
      <ProjectDetailClient
        project={project} // Pass the full project object (which includes TOC)
        relatedProjects={related}
        // No need to pass toc separately if it's embedded in project by getProjectBySlug
      />
      
      {/* Related Blog Posts for Internal Linking */}
      {relatedPosts.length > 0 && (
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 1rem' }}>
          <RelatedContent 
            posts={relatedPosts}
            title="// Related Blog Posts //"
          />
        </div>
      )}
    </>
  );
}