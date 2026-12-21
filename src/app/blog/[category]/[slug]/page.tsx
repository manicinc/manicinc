// src/app/blog/[category]/[slug]/page.tsx

import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image'; // Use Next.js Image for optimization
import type { Metadata } from 'next';

// Data fetching and types
import { getAllPosts, getPostBySlug } from '@/lib/getAllPosts'; // Adjust path
import { BlogPostExtended, TableOfContentsItem, AuthorInfo } from '@/types/blog'; // Adjust path
import { getRelatedProjectsForPost } from '@/lib/getRelatedContent'; // Related content

// Components
import Footer from '@/components/Footer/Footer'; // If rendered here, otherwise remove
import BlogSidebarClient from '@/app/blog/BlogSidebarClient'; // Sidebar TOC
import ShareButtons from '@/components/ShareButtonsClient'; // Share buttons
import GiscusClient from '@/components/Blog/GiscusClient'; // Giscus comments
import BlogAdsenseUnit from '@/components/Blog/BlogAdsenseUnit'; // Consent-gated blog article AdSense unit
import { AsciiArtPlaceholder } from '@/lib/asciiPlaceholders'; // Fallback image
import { CustomMarkdownRenderer } from '@/components/MarkdownRenderer'; // Markdown rendering
import BlogPageClient from './BlogPageClient'; // Client wrapper for reading mode etc.
import BlogNewsletterWrapper from '@/components/BlogNewsletterProvider'; // Newsletter with modal
import BlogNewsletterSection from '@/components/BlogNewsletterSection'; // Newsletter signup
import BreadcrumbSchema from '@/components/SEO/BreadcrumbSchema'; // Breadcrumb structured data
import ArticleSchema from '@/components/SEO/ArticleSchema'; // Article structured data
import RelatedContent from '@/components/RelatedContent'; // Related content component

import { formatDate } from '@/util/formatDate';
// Icons (Ensure these are correctly imported/defined in Icons.tsx)
import {
    IconOrnateCalendar, IconOrnateClock, IconOrnateTag, IconOrnateAuthor, IconArrowLeft
} from '@/components/Icons'; // Adjust path

// Styles
import "@/app/styles/blogs.css"; // Modularized blog specific styles
import { pageMetadata, clampDescription } from '@/lib/pageMetadata';
import { BLOG_ADSENSE_MIN_WORDS } from '@/lib/analytics/settings';

// Props for the page component and metadata function
type PageProps = {
    params: Promise<{ category: string; slug: string }>;
    // searchParams?: { [key: string]: string | string[] | undefined };
};


// --- generateStaticParams remains the same ---
export async function generateStaticParams(): Promise<{ category: string; slug: string }[]> {
    const posts: BlogPostExtended[] = getAllPosts();
    return posts.map(post => ({
        category: post.category || 'uncategorized',
        slug: post.slug || '',
    })).filter(p => p.slug && p.category !== 'uncategorized');
}

// --- Updated generateMetadata ---
// --- generateMetadata with Fix ---
export async function generateMetadata(
    { params }: PageProps
): Promise<Metadata> {
    const { slug } = await params;
    const post = getPostBySlug(slug) as BlogPostExtended | undefined;

    if (!post) {
        return { title: 'Post Not Found' };
    }

    const isSynthetic = (post.category || '').toLowerCase() === 'synthetic';
    const resolvedAuthorName =
        post.author?.name && (isSynthetic || !/^Manic Agen/i.test(post.author.name))
            ? post.author.name
            : 'Johnny Dunn';
    const meta = pageMetadata({
        path: `/blog/${post.category || 'uncategorized'}/${post.slug}`,
        title: post.title || 'Untitled post',
        description: clampDescription(post.excerpt || `${post.title}, from the Manic Agency blog.`),
        image: post.image || null,
        type: 'article',
        publishedTime: post.date ? new Date(post.date).toISOString() : undefined,
        modifiedTime: post.lastModified ? new Date(post.lastModified).toISOString() : undefined,
        authors: [resolvedAuthorName],
        tags: post.tags,
    });
    return {
        ...meta,
        authors: [
            {
                name: resolvedAuthorName,
                url: post.author?.githubUsername
                    ? `https://github.com/${post.author.githubUsername}`
                    : !isSynthetic
                      ? 'https://manic.agency/team'
                      : undefined,
            },
        ],
    };
}

// --- Page Component ---
export default async function BlogPostPage({ params }: PageProps) {
    const { category, slug } = await params;
    // Ensure getPostBySlug fetches all needed fields (author, contributors, lastModified etc.)
    const post = getPostBySlug(slug) as BlogPostExtended | undefined;

    if (!post || post.draft) {
        notFound();
    }

    const tocItems: TableOfContentsItem[] = post.tableOfContents?.items || [];
    const displaySidebar = tocItems.length > 0; // Simplified sidebar display logic
    
    // Generate post URL and identifier for comments
    const postUrl = `/blog/${category}/${slug}`;
    
    // Get related projects for internal linking
    const relatedProjects = getRelatedProjectsForPost(post, 3);
    const articleWordCount = (post.content || '').trim().split(/\s+/).filter(Boolean).length;
    const postCategory = (post.category || category || '').toLowerCase();
    const showBlogAdsense = postCategory !== 'synthetic' && category.toLowerCase() !== 'synthetic' && articleWordCount >= BLOG_ADSENSE_MIN_WORDS;

    return (
        <BlogNewsletterWrapper>
            {/* Breadcrumb structured data for SEO */}
            <BreadcrumbSchema items={[
                { name: 'Home', url: '/' },
                { name: 'Blog', url: '/blog' },
                { name: post.category?.replace(/-/g, ' ') || 'Uncategorized', url: `/blog/${post.category}` },
                { name: post.title || 'Post', url: postUrl }
            ]} />
            
            {/* Article structured data for SEO */}
            <ArticleSchema post={post} url={postUrl} />
            
            <BlogPageClient> {/* Client wrapper for Reading Mode, etc. */}
                {/* Main layout container - sidebar displayed based on `has-sidebar` */}
                <div className={`blog-layout-container ${displaySidebar ? 'has-sidebar' : 'no-sidebar'}`}>

                    {/* Sidebar (conditionally rendered) */}
                    {displaySidebar && (
                        <BlogSidebarClient tableOfContents={tocItems} postTitle={post.title || ''} />
                    )}

                    {/* Main Content Area */}
                    <div className="blog-main-content-area">
                        <article className="blog-post-container" id="post-content-top" >
                            {/* === Enhanced Post Header === */}
                            <header className="post-header">
                                <div className="back-to-blog-link-container">
                                    <Link href="/blog" className="back-to-blog-link">
                                        <IconArrowLeft size={14} className="mr-1.5"/> {/* Use Icon */}
                                        Back to All Entries
                                    </Link>
                                </div>

                                <h1 className="post-title">{post.title || 'Untitled Post'}</h1>

                                {/* === Updated Post Meta Section === */}
                                <div className="post-meta">
                                    {/* Author Info with Art Deco Icon */}
                                    {post.author && (
                                        <div className="meta-item author">
                                            <IconOrnateAuthor className="meta-icon" aria-hidden="true" />
                                            <div className="author-info">
                                                {post.author.avatarUrl && (
                                                    <Image
                                                        src={post.author.avatarUrl}
                                                        alt={post.author.name}
                                                        width={24} height={24}
                                                        className="author-avatar"
                                                    />
                                                )}
                                                {/* Link author name if GitHub username exists */}
                                                {post.author.githubUsername ? (
                                                    <a href={`https://github.com/${post.author.githubUsername}`} target="_blank" rel="noopener noreferrer" className="author-name hover:text-accent-highlight transition-colors">
                                                        {post.author.name}
                                                    </a>
                                                ) : (
                                                    <span className="author-name">{post.author.name}</span>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    {/* Published Date */}
                                    {post.date && (
                                        <div className="meta-item date">
                                            <IconOrnateCalendar className="meta-icon" aria-hidden="true" />
                                            <time dateTime={new Date(post.date).toISOString()}>
                                                Published {formatDate(post.date, 'long')}
                                            </time>
                                        </div>
                                    )}
                                    {/* Reading Time */}
                                    {post.readingTime && (
                                        <div className="meta-item reading-time">
                                            <IconOrnateClock className="meta-icon" aria-hidden="true" />
                                            <span>{post.readingTime} min read</span>
                                        </div>
                                    )}
                                    {/* Category */}
                                    {post.category && (
                                        <div className="meta-item category">
                                            <IconOrnateTag className="meta-icon" aria-hidden="true" />
                                            <Link href={`/blog?category=${post.category}`} className="post-category-link">
                                                {post.category.replace(/-/g, ' ')}
                                            </Link>
                                        </div>
                                    )}
                                </div>

                                {/* Tags (remain below meta block) */}
                                {post.tags && post.tags.length > 0 && (
                                    <div className="post-tags">
                                        <div className="tags-list">
                                            {post.tags.map(tag => (
                                                <Link href={`/blog?tags=${tag}`} key={tag} className="post-tag">
                                                    #{tag}
                                                </Link>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </header>

                            {/* Featured Image */}
                            <div className="post-featured-image-container">
                               {post.image ? (
                                  <figure className="post-featured-image">
                                     <Image
                                        src={post.image}
                                        alt={post.imageAlt || post.title || 'Featured image'}
                                        width={1600} // Provide appropriate dimensions
                                        height={900}
                                        className="featured-image"
                                        priority={true} // Load featured image eagerly
                                     />
                                     {post.imageCaption && <figcaption>{post.imageCaption}</figcaption>}
                                  </figure>
                               ) : (
                                  <AsciiArtPlaceholder className="post-ascii-placeholder" height="250px" padding="1rem" width="100%"/>
                               )}
                           </div>

                            {/* Main Content */}
                            <div className="post-content">
                                {/* Using Custom Renderer */}
                                <CustomMarkdownRenderer>{post.content || ''}</CustomMarkdownRenderer>
                            </div>

                            {/* Contributors Section (After Content) */}
                            {post.contributors && post.contributors.length > 0 && (
                                <section className="post-contributors">
                                    <h4>Contributors</h4>
                                    <ul>
                                        {post.contributors.map(contributor => (
                                            <li key={contributor.name}>
                                                {contributor.avatarUrl && (
                                                    <Image src={contributor.avatarUrl} alt={contributor.name} width={24} height={24} className="contributor-avatar"/>
                                                )}
                                                {contributor.githubUsername ? (
                                                    <a href={`https://github.com/${contributor.githubUsername}`} target="_blank" rel="noopener noreferrer" className="hover:text-accent-highlight transition-colors">{contributor.name}</a>
                                                ) : (
                                                    <span>{contributor.name}</span>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            )}

                            {/* Post Footer */}
                            <footer className="post-footer">
                                <ShareButtons title={post.title || ''} url={`/blog/${post.category || 'uncategorized'}/${post.slug}`} />
                            </footer>

                            {/* Consent-gated Google AdSense unit (long-form non-synthetic blog articles >= 650 words only) */}
                            {showBlogAdsense && (
                                <BlogAdsenseUnit category={postCategory} wordCount={articleWordCount} />
                            )}
                            
                            {/* Related Projects for Internal Linking */}
                            {relatedProjects.length > 0 && (
                                <RelatedContent 
                                    projects={relatedProjects}
                                    title="Related projects"
                                />
                            )}

                            {/* Comments Sections */}
                            <section className="post-comments" aria-labelledby="comments-heading">
                                <h2 id="comments-heading" className="comments-title">Join the Discussion</h2>
                                
                                {/* Giscus Comments */}
                                <div className="mt-8">
                                    <div className="giscus-header">
                                        <h3 className="giscus-title">Comments with GitHub</h3>
                                        <div className="giscus-divider"></div>
                                    </div>
                                    <GiscusClient />
                                </div>
                            </section>

                            {/* Newsletter signup for blog posts - moved after comments */}
                            <section className="post-newsletter-signup mt-16">
                                <BlogNewsletterSection 
                                    variant="blog" 
                                    background="accent"
                                />
                            </section>
                        </article>
                    </div> {/* End blog-main-content-area */}
                </div> {/* End blog-layout-container */}
            </BlogPageClient>
        </BlogNewsletterWrapper>
    );
}