import { getAllPosts } from "@/lib/getAllPosts";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { BlogPost } from "@/types/blog";
import { pageMetadata } from '@/lib/pageMetadata';
import type { Metadata } from 'next';

export async function generateStaticParams() {
    const posts = getAllPosts();
  
    const tagSet = new Set<string>();
    posts.forEach((post) => {
      post.tags?.forEach((tag) => {
        if (typeof tag === 'string' && tag.trim() !== '') {
          tagSet.add(tag.toLowerCase().trim());
        }
      });
    });
  
    const tags = Array.from(tagSet);
    
    if (tags.length === 0) {
      console.warn("[generateStaticParams] No tags found! Returning fallback for build.");
      return [{ tag: "placeholder" }];
    }
  
    return tags.map((tag) => ({ tag }));
}
  


export async function generateMetadata({ params }: { params: Promise<{ tag: string }> }): Promise<Metadata> {
    const { tag } = await params;
    const display = decodeURIComponent(tag);
    return pageMetadata({ path: `/tags/${tag}`, title: `Posts tagged ${display}`, description: `Manic Agency blog posts tagged ${display}: research, tutorials and essays on the topic.` });
}

export default async function TagPage({ params }: { params: Promise<{ tag: string }> }) {
    const { tag } = await params;
    const posts: BlogPost[] = getAllPosts().filter((post: BlogPost) =>
      post.tags?.map((t: string) => String(t).toLowerCase().trim()).includes(tag.toLowerCase())
    );
 
   if (posts.length === 0 && tag !== 'undefined') { // Check if tag actually exists
      console.warn(`No posts found for tag: ${tag}, rendering 404.`);
      return notFound();
   }
    // Make sure params.tag is decoded if it contains special characters from the URL
    const displayTag = decodeURIComponent(tag);
 
  return (
    <div className="blog-container mx-auto w-full max-w-5xl px-4 sm:px-6 py-10">
        <div className="blog-header">
            {/* Use decoded tag for display */}
            <h1 className="blog-title">#{displayTag}</h1>
            <p className="blog-meta">Posts tagged with “{displayTag}”</p>
        </div>

        <div className="blog-grid">
            {posts.map((post) => (
            <article key={post.slug} className="blog-card">
                {post.image && (
                <img
                    src={post.image}
                    alt={post.title}
                    className="blog-card-image"
                />
                )}
                <div className="blog-date">
                {post.date && (
                    <time dateTime={post.date}>{new Date(post.date).toLocaleDateString()}</time>
                )}
                </div>
                {post.category && (
                <div className="blog-category">
                    <Link href={`/blog/${post.category}`}>{post.category.toUpperCase()}</Link>
                </div>
                )}
                <h2 className="blog-entry-title">
                <Link
                    href={`/blog/${post.category}/${post.slug}`}
                    className="blog-link"
                >
                    {post.title}
                </Link>
                </h2>
                <p className="blog-excerpt">{post.excerpt}</p>
                {post.tags && (
                <div className="blog-tags">
                    {post.tags.map((tag) => (
                    <span key={tag} className="blog-tag">
                        #{tag}
                    </span>
                    ))}
                </div>
                )}
                <div className="readmore-container">
                <Link
                    href={`/blog/${post.category}/${post.slug}`}
                    className="readmore-link"
                >
                    Read More →
                </Link>
                </div>
            </article>
            ))}
        </div>
    </div>
    );
}
