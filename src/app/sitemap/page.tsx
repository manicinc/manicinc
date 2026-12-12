// src/app/sitemap/page.tsx
import type { Metadata } from 'next';
import "./sitemap.css"
import { getAllPosts } from "@/lib/getAllPosts";
import { getAllProjects } from "@/lib/getAllProjects";

export const metadata: Metadata = {
    title: 'Site Architecture - Manic Agency',
    description: 'Complete sitemap for Manic Agency - Experimental Creative Development & Design Studio. Navigate our digital ecosystem of AI experiments, creative tools, and mystical innovations.',
    keywords: [
        'sitemap',
        'site navigation',
        'manic agency pages',
        'experimental development',
        'creative tools',
        'AI projects'
    ],
    authors: [{ name: 'Manic Agency', url: 'https://manic.agency' }],
    alternates: {
        canonical: '/sitemap'
    },
    openGraph: {
        type: 'website',
        locale: 'en_US',
        url: '/sitemap',
        siteName: 'Manic Agency',
        title: 'Site Architecture - Manic Agency',
        description: 'Complete navigation map for Manic Agency\'s experimental digital ecosystem.',
    },
    robots: {
        index: true,
        follow: true,
    }
};

// Built from the same data as the pages, so every link here has a page behind it.
const titleCase = (s: string) => s.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export default function SitemapPage() {
    const projects = getAllProjects().filter((p) => !p.draft);
    const projectCategories = Array.from(new Set(projects.map((p) => p.category))).sort();
    const posts = getAllPosts().filter((p) => p.category && p.slug && !String(p.category).includes('/'));
    const postCategories = Array.from(new Set(posts.map((p) => String(p.category)))).sort();

    return (
        <div className="sitemap-container">
            <header className="sitemap-header">
                <h1>Sitemap</h1>
                <p className="subtitle">Every page on manic.agency.</p>
            </header>

            <div className="sitemap-grid">
                <section className="sitemap-section">
                    <div className="section-header"><h2>Agency</h2></div>
                    <ul>
                        <li><a href="/">Home</a></li>
                        <li><a href="/mission">Mission</a></li>
                        <li><a href="/team">Team</a></li>
                        <li><a href="/process">Process</a></li>
                        <li><a href="/open-source">Open source</a></li>
                        <li><a href="/contact">Contact</a></li>
                    </ul>
                </section>

                {projectCategories.map((cat) => (
                    <section className="sitemap-section" key={`projects-${cat}`}>
                        <div className="section-header"><h2>Projects: {titleCase(cat)}</h2></div>
                        <ul>
                            <li><a href={`/projects/${cat}`}>All {titleCase(cat)} projects</a></li>
                            {projects.filter((p) => p.category === cat).map((p) => (
                                <li key={p.slug}><a href={`/projects/${p.category}/${p.slug}`}>{p.title}</a></li>
                            ))}
                        </ul>
                    </section>
                ))}

                {postCategories.map((cat) => (
                    <section className="sitemap-section" key={`blog-${cat}`}>
                        <div className="section-header"><h2>Blog: {titleCase(cat)}</h2></div>
                        <ul>
                            <li><a href={`/blog/${cat}`}>All {titleCase(cat)} posts</a></li>
                            {posts.filter((p) => String(p.category) === cat).map((p) => (
                                <li key={p.slug}><a href={`/blog/${p.category}/${p.slug}`}>{p.title}</a></li>
                            ))}
                        </ul>
                    </section>
                ))}

                <section className="sitemap-section">
                    <div className="section-header"><h2>More</h2></div>
                    <ul>
                        <li><a href="/projects">All projects</a></li>
                        <li><a href="/blog">All blog posts</a></li>
                        <li><a href="/tags">Tags</a></li>
                        <li><a href="/privacy">Privacy policy</a></li>
                        <li><a href="/terms">Terms of service</a></li>
                    </ul>
                </section>
            </div>
        </div>
    );
}
