// src/app/blog/BlogListClient.tsx
'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import { BlogPost } from '@/types/blog';
import { AsciiArtPlaceholder } from '@/lib/asciiPlaceholders';

import { EB_Garamond } from 'next/font/google';
import { cardThumb } from '@/lib/thumbs';

// Import Icons
import {
    IconChevronDown, IconOrnateSliders, IconOrnateSearch, IconOrnateX,
    IconOrnateCalendar, IconOrnateTag, IconOrnateClock, IconOrnateAuthor,
    IconArrowRight
    // Add specific sort icons if available
} from '@/components/Icons'; // Adjust path

const ebGaramond = EB_Garamond({
  subsets: ['latin'],
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-meta-blog',
});

const INITIAL_TAG_LIMIT = 12;

// Props only needs initialPosts now
interface BlogListClientProps {
    initialPosts: BlogPost[];
}

// Helper function
const getUniqueItems = (posts: BlogPost[], key: 'tags' | 'category'): string[] => {
    const items = new Set<string>();
    posts.forEach(post => {
        if (key === 'tags' && post.tags) { post.tags.forEach(tag => tag && items.add(tag)); }
        else if (key === 'category' && post.category) { items.add(post.category); }
    });
    return Array.from(items).sort((a, b) => a.localeCompare(b));
};


const BlogListClient = React.memo(({ initialPosts }: BlogListClientProps) => {
    const router = useRouter();
    const pathname = usePathname();
    // ?category= and ?tags= are read from the address after mount. useSearchParams
    // would make the static export ship a "Loading" placeholder instead of the list.
    const [searchParams, setSearchParams] = useState<URLSearchParams>(() => new URLSearchParams());
    useEffect(() => {
        const read = () => setSearchParams(new URLSearchParams(window.location.search));
        read();
        window.addEventListener('popstate', read);
        return () => window.removeEventListener('popstate', read);
    }, []);

    // State initialized to defaults, NOT from searchParams initially
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [selectedTags, setSelectedTags] = useState<string[]>([]);
    const [sortBy, setSortBy] = useState<'dateDesc' | 'dateAsc' | 'titleAsc' | 'titleDesc'>('dateDesc');
    const [isMounted, setIsMounted] = useState(false); // Track client-side mounting

    // UI State - lazy initial state for filter panel
    // Collapsed on the server and the first client render (same HTML); a saved choice is read after mount.
    const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false); // collapsed by default so posts lead the page
    const [showAllTags, setShowAllTags] = useState(false);

    // Effect runs only on the client, AFTER mount
    useEffect(() => {
        setIsMounted(true);
        try {
            const saved = localStorage.getItem('blogFilterPanelOpen');
            if (saved !== null) setIsFilterPanelOpen(saved === 'true');
        } catch { /* storage unavailable */ }
        // Read params from the hook *inside* the effect
        const categoryFromUrl = searchParams.get('category');
        const tagsFromUrl = searchParams.getAll('tags');
        setSelectedCategory(categoryFromUrl);
        setSelectedTags(tagsFromUrl);
    }, [searchParams]); // Dependency ensures it re-runs if URL params change client-side

    // Derive unique items (no change)
    const uniqueCategories = useMemo(() => getUniqueItems(initialPosts, 'category'), [initialPosts]);
    const uniqueTags = useMemo(() => getUniqueItems(initialPosts, 'tags'), [initialPosts]);

    // Filter and sort posts (no change in logic)
    const filteredAndSortedPosts = useMemo(() => {
        // This logic now correctly uses the state, which is updated by useEffect after mount
        let filtered = initialPosts.filter(post => {
             const lowerSearchTerm = searchTerm.toLowerCase();
             const searchMatch = searchTerm ? (post.title?.toLowerCase().includes(lowerSearchTerm) || post.excerpt?.toLowerCase().includes(lowerSearchTerm) || post.tags?.some(tag => tag.toLowerCase().includes(lowerSearchTerm)) || post.category?.toLowerCase().includes(lowerSearchTerm)) : true;
             const categoryMatch = selectedCategory ? post.category === selectedCategory : true;
             const tagsMatch = selectedTags.length > 0 ? selectedTags.every(tag => post.tags?.includes(tag)) : true;
            return searchMatch && categoryMatch && tagsMatch && !post.draft;
        });
        filtered.sort((a, b) => {
            const dateA = new Date(a.date || 0).getTime(); const dateB = new Date(b.date || 0).getTime();
            const titleA = a.title || ''; const titleB = b.title || '';
             switch (sortBy) {
                 case 'dateAsc': return dateA - dateB; case 'titleAsc': return titleA.localeCompare(titleB);
                 case 'titleDesc': return titleB.localeCompare(titleA); case 'dateDesc': default: return dateB - dateA;
             }
        });
        return filtered;
    }, [initialPosts, searchTerm, selectedCategory, selectedTags, sortBy]);

    // --- Handlers ---
    // Function to update URL search params (optional, based on desired UX)
    const updateUrlParams = (newFilters: { category?: string | null, tags?: string[] }) => {
         const currentParams = new URLSearchParams(Array.from(searchParams.entries())); // Get current params

         // Update category
         if (newFilters.category) {
             currentParams.set('category', newFilters.category);
         } else {
             currentParams.delete('category');
         }

         // Update tags (remove all first, then add selected)
         currentParams.delete('tags');
         (newFilters.tags || []).forEach(tag => currentParams.append('tags', tag));

         const queryString = currentParams.toString();
         // Use router.push or router.replace. Replace avoids adding to browser history.
         router.replace(`${pathname}${queryString ? `?${queryString}` : ''}`, { scroll: false });
     };

    const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value);
    }, []);
    const clearSearch = useCallback(() => setSearchTerm(''), []);

    const handleCategoryClick = useCallback((category: string | null) => {
        const newCategory = selectedCategory === category ? null : category;
        setSelectedCategory(newCategory);
        // updateUrlParams({ category: newCategory, tags: selectedTags }); // Update URL
    }, [selectedCategory]);

    const handleTagClick = useCallback((tag: string) => {
        setSelectedTags(prev =>
            prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
        );
        // updateUrlParams({ category: selectedCategory, tags: newTags }); // Update URL
    }, []);

    const handleSortChange = useCallback((newSortBy: typeof sortBy) => setSortBy(newSortBy), []);

    const resetFilters = useCallback(() => {
        setSearchTerm('');
        setSelectedCategory(null);
        setSelectedTags([]);
        setSortBy('dateDesc');
        setShowAllTags(false);
       // updateUrlParams({ category: null, tags: [] }); // Update URL
    }, []);
    const toggleFilterPanel = useCallback(() => {
        setIsFilterPanelOpen(prev => {
            const newState = !prev;
            // Save preference to localStorage
            if (typeof window !== 'undefined') {
                localStorage.setItem('blogFilterPanelOpen', String(newState));
            }
            return newState;
        });
    }, []);
    const toggleShowAllTags = useCallback(() => setShowAllTags(prev => !prev), []);

    const displayedTags = showAllTags ? uniqueTags : uniqueTags.slice(0, INITIAL_TAG_LIMIT);

    // The list renders in the server HTML (no "Initializing" placeholder until scripts load).

    // Memoize tag and category buttons to prevent unnecessary re-renders
    const CategoryButton = React.memo(({ category, isActive, onClick }: any) => (
        <button
            onClick={() => onClick(category)}
            className={`blog-category-filter ${isActive ? 'active' : ''}`}
        >
            {category.replace(/-/g, ' ')}
        </button>
    ));
    CategoryButton.displayName = 'CategoryButton';

    const TagButton = React.memo(({ tag, isActive, onClick }: any) => (
        <button
            onClick={() => onClick(tag)}
            className={`blog-tag-filter ${isActive ? 'active' : ''}`}
        >
            #{tag}
        </button>
    ));
    TagButton.displayName = 'TagButton';

    // Memoized Blog Card Component for better performance
    const BlogCard = React.memo(({ post, index, onCategoryClick, onTagClick }: {
        post: BlogPost;
        index: number;
        onCategoryClick: (category: string | null) => void;
        onTagClick: (tag: string) => void;
    }) => (
        <div className="blog-card">
            <Link prefetch={false} href={`/blog/${post.category || 'uncategorized'}/${post.slug}`} className="blog-card-image-link" aria-label={post.title}>
                <div className="blog-card-image">
                    {post.image ? (
                        <Image
                            src={cardThumb(post.image) || post.image || ''}
                            alt={post.title || 'Blog post image'}
                            width={400}
                            height={250}
                            loading={index < 3 ? "eager" : "lazy"}
                            priority={index < 3}
                            fetchPriority={index < 3 ? "high" : "auto"}
                            decoding="async"
                            sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
                            className="blog-card-img"
                        />
                    ) : (
                        <div className="blog-card-placeholder">
                            <AsciiArtPlaceholder animate={true} width="100%" height="100%"/>
                        </div>
                    )}
                </div>
            </Link>
            <div className="blog-card-content">
                {post.category && (
                    <div className="blog-category">
                        <button onClick={() => onCategoryClick(post.category || null)} className="category-name">
                            {post.category.replace(/-/g, ' ')}
                        </button>
                    </div>
                )}
                <h2 className="blog-entry-title">
                    <Link href={`/blog/${post.category || 'uncategorized'}/${post.slug}`} className="blog-link">
                        {post.title || 'Untitled Post'}
                    </Link>
                </h2>
                <div className="blog-meta">
                    {post.author && (
                        <span className="blog-author">
                            <IconOrnateAuthor size={14}/>
                            {post.author.githubUsername ? (
                                <a href={`https://github.com/${post.author.githubUsername}`} target="_blank" rel="noopener noreferrer" className="author-link">
                                    {post.author.name}
                                </a>
                            ) : (
                                <span className="author-name">{post.author.name}</span>
                            )}
                        </span>
                    )}
                    {post.date && (
                        <span className="blog-date">
                            <IconOrnateCalendar size={14}/>
                            <time dateTime={post.date ? new Date(post.date).toISOString() : undefined}>
                                {new Date(post.date).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                    timeZone: 'UTC'
                                })}
                            </time>
                        </span>
                    )}
                    {post.readingTime && (
                        <span className="blog-reading-time">
                            <IconOrnateClock size={14}/> {post.readingTime} min read
                        </span>
                    )}
                </div>
                <p className="blog-excerpt">{post.excerpt || 'No excerpt available...'}</p>
                {post.tags && post.tags.length > 0 && (
                    <div className="blog-tags">
                        {post.tags.slice(0, 3).map(tag => (
                            <button key={tag} onClick={() => onTagClick(tag)} className="blog-tag">
                                #{tag}
                            </button>
                        ))}
                        {post.tags.length > 3 && (
                            <span className="blog-tag-ellipsis">...</span>
                        )}
                    </div>
                )}
                <div className="readmore-container">
                    <Link
                      href={`/blog/${post.category || 'uncategorized'}/${post.slug}`}
                      className="readmore-link"
                      aria-label={`Read entry: ${post.title || 'Untitled Post'}`}
                    >
                        Read Entry <IconArrowRight size={12} className="arrow"/>
                    </Link>
                </div>
            </div>
        </div>
    ));
    BlogCard.displayName = 'BlogCard';

    // --- JSX RENDER ---
    return (
        <div className={ebGaramond.className}>
            {/* Collapsible Filter Panel */}
            <div className={`filter-panel-container ${!isFilterPanelOpen ? 'collapsed' : ''}`}>
                <div className="filter-panel-header" onClick={toggleFilterPanel} role="button" tabIndex={0} aria-expanded={isFilterPanelOpen} aria-controls="filter-panel-content">
                    <button className="filter-panel-toggle" aria-label={isFilterPanelOpen ? "Hide Tuning" : "Show Tuning"}>
                        <IconOrnateSliders /> <span>{isFilterPanelOpen ? "Hide Tuning" : "Show Tuning"}</span> <IconChevronDown className="toggle-icon" />
                    </button>
                </div>
                <div id="filter-panel-content" className="blog-filters">
                    {/* Search */}
                    <div className="filter-group search-filter-group">
                        <label htmlFor="blog-search" className="filter-label"><IconOrnateSearch className="filter-icon"/> Inquire Within</label>
                        <div className="relative"><span className="search-icon absolute"><IconOrnateSearch size={18}/></span><input type="text" id="blog-search" placeholder="Search entries..." value={searchTerm} onChange={handleSearchChange} className="blog-search-input"/>{searchTerm && ( <button onClick={clearSearch} className="blog-search-clear" aria-label="Clear search"><IconOrnateX size={14}/></button> )}</div>
                    </div>
                    {/* Sort */}
                    <div className="filter-group sort-filter-group">
                        <label className="filter-label">Arrange By:</label>
                        <div className="sort-buttons">
                             <button onClick={() => handleSortChange('dateDesc')} className={`sort-button ${sortBy === 'dateDesc' ? 'active' : ''}`}><IconOrnateCalendar /> Published (Newest)</button>
                             <button onClick={() => handleSortChange('dateAsc')} className={`sort-button ${sortBy === 'dateAsc' ? 'active' : ''}`}><IconOrnateCalendar style={{transform: 'scaleY(-1)'}}/> Published (Oldest)</button>
                             <button onClick={() => handleSortChange('titleAsc')} className={`sort-button ${sortBy === 'titleAsc' ? 'active' : ''}`}><IconOrnateTag /> Title (A-Z)</button>
                             <button onClick={() => handleSortChange('titleDesc')} className={`sort-button ${sortBy === 'titleDesc' ? 'active' : ''}`}><IconOrnateTag style={{transform: 'scaleY(-1)'}}/> Title (Z-A)</button>
                        </div>
                    </div>
                     {/* Categories */}
                    {uniqueCategories.length > 0 && ( <div className="filter-group category-filter-group"> <label className="filter-label"><IconOrnateTag className="filter-icon" /> Chapters</label> <div className="filter-options">{uniqueCategories.map(category => (<CategoryButton key={category} category={category} isActive={selectedCategory === category} onClick={handleCategoryClick} />))}</div> </div> )}
                     {/* Tags */}
                     {uniqueTags.length > 0 && ( <div className="filter-group tag-filter-group"> <label className="filter-label"><IconOrnateTag className="filter-icon" /> Terms</label> <div className="filter-options">{displayedTags.map(tag => (<TagButton key={tag} tag={tag} isActive={selectedTags.includes(tag)} onClick={handleTagClick} />))}</div> {uniqueTags.length > INITIAL_TAG_LIMIT && (<button onClick={toggleShowAllTags} className="show-more-tags-btn">{showAllTags ? 'Show Fewer...' : `Show All (${uniqueTags.length})...`}</button>)}</div> )}
                </div>
            </div>

            {/* Filter Summary */}
            {(selectedCategory || selectedTags.length > 0 || searchTerm) && (
                <div className="filter-summary">
                    <span className="results-count">Filtered Results ({filteredAndSortedPosts.length} found):</span>
                    <div className="active-filters">
                        {searchTerm && (<span className="active-filter"><span>Search: &ldquo;{searchTerm}&rdquo;</span><button onClick={clearSearch} aria-label="Clear search term"><IconOrnateX size={12}/></button></span>)}
                        {selectedCategory && (<span className="active-filter"><span>Chapter: {selectedCategory.replace(/-/g, ' ')}</span><button onClick={() => handleCategoryClick(null)} aria-label={`Remove category filter ${selectedCategory}`}><IconOrnateX size={12}/></button></span>)}
                        {selectedTags.map(tag => (<span key={tag} className="active-filter"><span>Term: #{tag}</span><button onClick={() => handleTagClick(tag)} aria-label={`Remove tag filter ${tag}`}><IconOrnateX size={12}/></button></span>))}
                    </div>
                    <button onClick={resetFilters} className="reset-filters-btn ml-auto">Reset Filters</button>
                </div>
            )}

            {/* Blog Post Grid */}
            {filteredAndSortedPosts.length > 0 ? (
                <div className="blog-grid">
                    {filteredAndSortedPosts.map((post, index) => (
                        <BlogCard
                            key={post.slug}
                            post={post}
                            index={index}
                            onCategoryClick={handleCategoryClick}
                            onTagClick={handleTagClick}
                        />
                    ))}
                </div>
            ) : ( <div className="blog-empty-state"><h2 className="empty-title">Nothing Found Down This Hole...</h2><p className="empty-description">Perhaps adjust your filters or clear them to see all available chronicles from the Looking Glass.</p><button onClick={resetFilters} className="reset-filters-btn">Reset Filters</button></div> )}
        </div>
    );
});

BlogListClient.displayName = 'BlogListClient';
export default BlogListClient;