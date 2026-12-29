// src/app/blog/BlogListClient.tsx
'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { BlogPost } from '@/types/blog';
import { AsciiArtPlaceholder } from '@/lib/asciiPlaceholders';

import { EB_Garamond } from 'next/font/google';
import { cardThumb } from '@/lib/thumbs';

// Import Icons
import {
    IconChevronDown, IconOrnateSliders, IconOrnateSearch, IconOrnateX,
    IconOrnateCalendar, IconOrnateClock, IconOrnateAuthor,
    IconArrowRight
} from '@/components/Icons';

const ebGaramond = EB_Garamond({
  subsets: ['latin'],
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-meta-blog',
});

type SortOption = 'dateDesc' | 'dateAsc' | 'titleAsc' | 'titleDesc';

interface BlogListClientProps {
    initialPosts: BlogPost[];
}

const getUniqueItems = (posts: BlogPost[], key: 'tags' | 'category'): string[] => {
    const items = new Set<string>();
    posts.forEach(post => {
        if (key === 'tags' && post.tags) { post.tags.forEach(tag => tag && items.add(tag)); }
        else if (key === 'category' && post.category) { items.add(post.category); }
    });
    return Array.from(items).sort((a, b) => a.localeCompare(b));
};

const CategoryButton = React.memo(({ category, isActive, onClick }: {
    category: string;
    isActive: boolean;
    onClick: (category: string | null) => void;
}) => (
    <button
        type="button"
        onClick={() => onClick(category)}
        className={`blog-category-filter ${isActive ? 'active' : ''}`}
        aria-pressed={isActive}
    >
        {category.replace(/-/g, ' ')}
    </button>
));
CategoryButton.displayName = 'CategoryButton';

const TagButton = React.memo(({ tag, isActive, onClick }: {
    tag: string;
    isActive: boolean;
    onClick: (tag: string) => void;
}) => (
    <button
        type="button"
        onClick={() => onClick(tag)}
        className={`blog-tag-filter ${isActive ? 'active' : ''}`}
        aria-pressed={isActive}
    >
        #{tag}
    </button>
));
TagButton.displayName = 'TagButton';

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
                    <button type="button" onClick={() => onCategoryClick(post.category || null)} className="category-name">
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
                        <button type="button" key={tag} onClick={() => onTagClick(tag)} className="blog-tag">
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

const BlogListClient = React.memo(({ initialPosts }: BlogListClientProps) => {
    const [searchParams, setSearchParams] = useState<URLSearchParams>(() => new URLSearchParams());
    useEffect(() => {
        const read = () => setSearchParams(new URLSearchParams(window.location.search));
        read();
        window.addEventListener('popstate', read);
        return () => window.removeEventListener('popstate', read);
    }, []);

    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [selectedTags, setSelectedTags] = useState<string[]>([]);
    const [sortBy, setSortBy] = useState<SortOption>('dateDesc');

    // Collapsed on server and first client render; saved preference read after mount.
    const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);

    // Horizontal tag rail scroll arrows
    const tagRailRef = useRef<HTMLDivElement>(null);
    const [tagScrollState, setTagScrollState] = useState({ canLeft: false, canRight: false });

    useEffect(() => {
        try {
            const saved = localStorage.getItem('blogFilterPanelOpen');
            if (saved !== null) setIsFilterPanelOpen(saved === 'true');
        } catch { /* storage unavailable */ }
        const categoryFromUrl = searchParams.get('category');
        const tagsFromUrl = searchParams.getAll('tags');
        setSelectedCategory(categoryFromUrl);
        setSelectedTags(tagsFromUrl);
    }, [searchParams]);

    const uniqueCategories = useMemo(() => getUniqueItems(initialPosts, 'category'), [initialPosts]);
    const uniqueTags = useMemo(() => getUniqueItems(initialPosts, 'tags'), [initialPosts]);

    const syncTagRailOverflow = useCallback(() => {
        const el = tagRailRef.current;
        if (!el) return;
        const canLeft = el.scrollLeft > 4;
        const canRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
        setTagScrollState(prev =>
            prev.canLeft === canLeft && prev.canRight === canRight ? prev : { canLeft, canRight }
        );
    }, []);

    useEffect(() => {
        if (!isFilterPanelOpen) return;
        const raf = window.requestAnimationFrame(syncTagRailOverflow);
        window.addEventListener('resize', syncTagRailOverflow, { passive: true });
        return () => {
            window.cancelAnimationFrame(raf);
            window.removeEventListener('resize', syncTagRailOverflow);
        };
    }, [isFilterPanelOpen, uniqueTags.length, syncTagRailOverflow]);

    const scrollTagRail = useCallback((direction: -1 | 1) => {
        const el = tagRailRef.current;
        if (!el) return;
        el.scrollBy({ left: direction * 220, behavior: 'smooth' });
    }, []);

    const handleTagRailKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            scrollTagRail(1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            scrollTagRail(-1);
        }
    }, [scrollTagRail]);

    const filteredAndSortedPosts = useMemo(() => {
        const lowerSearchTerm = searchTerm.toLowerCase();
        const filtered = initialPosts.filter(post => {
            const searchMatch = searchTerm
                ? (post.title?.toLowerCase().includes(lowerSearchTerm) ||
                    post.excerpt?.toLowerCase().includes(lowerSearchTerm) ||
                    post.tags?.some(tag => tag.toLowerCase().includes(lowerSearchTerm)) ||
                    post.category?.toLowerCase().includes(lowerSearchTerm))
                : true;
            const categoryMatch = selectedCategory ? post.category === selectedCategory : true;
            const tagsMatch = selectedTags.length > 0 ? selectedTags.every(tag => post.tags?.includes(tag)) : true;
            return searchMatch && categoryMatch && tagsMatch && !post.draft;
        });
        filtered.sort((a, b) => {
            const dateA = new Date(a.date || 0).getTime();
            const dateB = new Date(b.date || 0).getTime();
            const titleA = a.title || '';
            const titleB = b.title || '';
            switch (sortBy) {
                case 'dateAsc': return dateA - dateB;
                case 'titleAsc': return titleA.localeCompare(titleB);
                case 'titleDesc': return titleB.localeCompare(titleA);
                case 'dateDesc': default: return dateB - dateA;
            }
        });
        return filtered;
    }, [initialPosts, searchTerm, selectedCategory, selectedTags, sortBy]);

    const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value);
    }, []);
    const clearSearch = useCallback(() => setSearchTerm(''), []);

    const handleCategoryClick = useCallback((category: string | null) => {
        setSelectedCategory(prev => (prev === category ? null : category));
    }, []);

    const handleTagClick = useCallback((tag: string) => {
        setSelectedTags(prev =>
            prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
        );
    }, []);

    const handleSortChange = useCallback((newSortBy: SortOption) => setSortBy(newSortBy), []);

    const resetFilters = useCallback(() => {
        setSearchTerm('');
        setSelectedCategory(null);
        setSelectedTags([]);
        setSortBy('dateDesc');
    }, []);

    const toggleFilterPanel = useCallback(() => {
        setIsFilterPanelOpen(prev => {
            const newState = !prev;
            try {
                if (typeof window !== 'undefined') {
                    localStorage.setItem('blogFilterPanelOpen', String(newState));
                }
            } catch { /* storage unavailable */ }
            return newState;
        });
    }, []);

    const activeFilterCount = (searchTerm ? 1 : 0) + (selectedCategory ? 1 : 0) + selectedTags.length + (sortBy !== 'dateDesc' ? 1 : 0);
    const hasActiveFilters = Boolean(selectedCategory || selectedTags.length > 0 || searchTerm);

    return (
        <div className={ebGaramond.className}>
            {/* Compact Collapsible Tuning Panel */}
            <div className={`filter-panel-container ${!isFilterPanelOpen ? 'collapsed' : ''}`}>
                <div className="filter-panel-header">
                    <button
                        type="button"
                        className="filter-panel-toggle"
                        onClick={toggleFilterPanel}
                        aria-expanded={isFilterPanelOpen}
                        aria-controls="filter-panel-content"
                        aria-label={isFilterPanelOpen ? "Hide Tuning" : "Show Tuning"}
                    >
                        <IconOrnateSliders />
                        <span>{isFilterPanelOpen ? "Hide Tuning" : "Show Tuning"}</span>
                        {activeFilterCount > 0 && (
                            <span className="filter-active-badge" aria-label={`${activeFilterCount} active filters`}>
                                {activeFilterCount}
                            </span>
                        )}
                        <IconChevronDown className="toggle-icon" />
                    </button>
                    <span className="filter-entry-count">
                        {filteredAndSortedPosts.length} {filteredAndSortedPosts.length === 1 ? 'entry' : 'entries'}
                    </span>
                </div>

                <div id="filter-panel-content" className="blog-filters">
                    {/* Row 1: Compact Search + Segmented Sort + Chapters */}
                    <div className="tuning-row-primary">
                        <div className="filter-group search-filter-group">
                            <label htmlFor="blog-search" className="sr-only">Search entries</label>
                            <div className="relative">
                                <span className="search-icon absolute"><IconOrnateSearch size={15}/></span>
                                <input
                                    type="text"
                                    id="blog-search"
                                    placeholder="Search entries..."
                                    value={searchTerm}
                                    onChange={handleSearchChange}
                                    className="blog-search-input"
                                />
                                {searchTerm && (
                                    <button type="button" onClick={clearSearch} className="blog-search-clear" aria-label="Clear search">
                                        <IconOrnateX size={13}/>
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="filter-group sort-filter-group" role="group" aria-label="Sort entries">
                            <span className="filter-inline-label">Sort</span>
                            <div className="sort-buttons">
                                <button type="button" onClick={() => handleSortChange('dateDesc')} className={`sort-button ${sortBy === 'dateDesc' ? 'active' : ''}`} aria-pressed={sortBy === 'dateDesc'}>Newest</button>
                                <button type="button" onClick={() => handleSortChange('dateAsc')} className={`sort-button ${sortBy === 'dateAsc' ? 'active' : ''}`} aria-pressed={sortBy === 'dateAsc'}>Oldest</button>
                                <button type="button" onClick={() => handleSortChange('titleAsc')} className={`sort-button ${sortBy === 'titleAsc' ? 'active' : ''}`} aria-pressed={sortBy === 'titleAsc'}>A–Z</button>
                                <button type="button" onClick={() => handleSortChange('titleDesc')} className={`sort-button ${sortBy === 'titleDesc' ? 'active' : ''}`} aria-pressed={sortBy === 'titleDesc'}>Z–A</button>
                            </div>
                        </div>

                        {uniqueCategories.length > 0 && (
                            <div className="filter-group category-filter-group" role="group" aria-label="Filter by chapter">
                                <span className="filter-inline-label">Chapters</span>
                                <div className="filter-options">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedCategory(null)}
                                        className={`blog-category-filter ${selectedCategory === null ? 'active' : ''}`}
                                        aria-pressed={selectedCategory === null}
                                    >
                                        All
                                    </button>
                                    {uniqueCategories.map(category => (
                                        <CategoryButton
                                            key={category}
                                            category={category}
                                            isActive={selectedCategory === category}
                                            onClick={handleCategoryClick}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Row 2: Compact Single-Row Terms Carousel with L/R Arrows */}
                    {uniqueTags.length > 0 && (
                        <div className="tuning-row-tags" role="group" aria-label="Filter by topic tag">
                            <span className="filter-inline-label">Terms</span>
                            <div className="tag-rail-carousel">
                                <button
                                    type="button"
                                    className="tag-rail-arrow"
                                    onClick={() => scrollTagRail(-1)}
                                    disabled={!tagScrollState.canLeft}
                                    aria-label="Scroll tags left"
                                >
                                    ‹
                                </button>
                                <div
                                    ref={tagRailRef}
                                    className="tag-rail-scroll"
                                    tabIndex={0}
                                    onScroll={syncTagRailOverflow}
                                    onKeyDown={handleTagRailKeyDown}
                                    aria-label="Topic tags"
                                >
                                    {uniqueTags.map(tag => (
                                        <TagButton
                                            key={tag}
                                            tag={tag}
                                            isActive={selectedTags.includes(tag)}
                                            onClick={handleTagClick}
                                        />
                                    ))}
                                </div>
                                <button
                                    type="button"
                                    className="tag-rail-arrow"
                                    onClick={() => scrollTagRail(1)}
                                    disabled={!tagScrollState.canRight}
                                    aria-label="Scroll tags right"
                                >
                                    ›
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Compact Filter Summary */}
            {hasActiveFilters && (
                <div className="filter-summary">
                    <span className="results-count">{filteredAndSortedPosts.length} matching:</span>
                    <div className="active-filters">
                        {searchTerm && (
                            <span className="active-filter">
                                <span>&ldquo;{searchTerm}&rdquo;</span>
                                <button type="button" onClick={clearSearch} aria-label="Clear search term"><IconOrnateX size={11}/></button>
                            </span>
                        )}
                        {selectedCategory && (
                            <span className="active-filter">
                                <span>{selectedCategory.replace(/-/g, ' ')}</span>
                                <button type="button" onClick={() => handleCategoryClick(null)} aria-label={`Remove category filter ${selectedCategory}`}><IconOrnateX size={11}/></button>
                            </span>
                        )}
                        {selectedTags.map(tag => (
                            <span key={tag} className="active-filter">
                                <span>#{tag}</span>
                                <button type="button" onClick={() => handleTagClick(tag)} aria-label={`Remove tag filter ${tag}`}><IconOrnateX size={11}/></button>
                            </span>
                        ))}
                    </div>
                    <button type="button" onClick={resetFilters} className="reset-filters-btn ml-auto">Reset</button>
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
            ) : (
                <div className="blog-empty-state">
                    <h2 className="empty-title">Nothing Found Down This Hole...</h2>
                    <p className="empty-description">Perhaps adjust your filters or clear them to see all available chronicles from the Looking Glass.</p>
                    <button type="button" onClick={resetFilters} className="reset-filters-btn">Reset Filters</button>
                </div>
            )}
        </div>
    );
});

BlogListClient.displayName = 'BlogListClient';
export default BlogListClient;
