// src/app/blog/BlogSidebarClient.tsx
'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { TableOfContentsItem } from '@/types/blog';
import { BookOpen, X, Hash, Home, ChevronsLeft, ChevronsRight } from 'lucide-react';
import Link from 'next/link';
import {
    IconPageTurnNext,
    IconPageTurnPrev,
    IconOrnateUpArrow,
    IconOrnateList,
} from '@/components/Icons';
import ScrollToTop from '@/components/ScrollBtns/ScrollToTop';

const generateSlug = (text: string): string => {
    if (!text) return '';
    return text
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
};

interface Props {
    tableOfContents: TableOfContentsItem[];
    postTitle: string;
}

const TOP_LINK_ID = 'post-content-top';

const BlogSidebarClient = React.memo(({ tableOfContents = [], postTitle }: Props) => {
    const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
    const [isMobileTocOpen, setIsMobileTocOpen] = useState(false);
    const [showBackToTop, setShowBackToTop] = useState(false);
    const [showNumbering, setShowNumbering] = useState(true);

    const sidebarRef = useRef<HTMLElement>(null);
    const sidebarContentRef = useRef<HTMLDivElement>(null);
    const desktopTocListRef = useRef<HTMLUListElement>(null);
    const mobileTocListRef = useRef<HTMLUListElement>(null);
    const mobileOverlayRef = useRef<HTMLDivElement>(null);

    const activeHeadingRef = useRef<string>(TOP_LINK_ID);
    const showBackToTopRef = useRef<boolean>(false);
    const isDesktopOpenRef = useRef<boolean>(true);
    const isPointerInSidebarRef = useRef<boolean>(false);
    const lastManualSidebarScrollRef = useRef<number>(0);
    const programmaticSidebarScrollUntilRef = useRef<number>(0);
    const headingOffsetsRef = useRef<Array<{ id: string; top: number }>>([]);
    const cachedHeaderOffsetRef = useRef<number>(92);
    const cachedPageBottomRef = useRef<number>(0);

    // Hydrate saved preferences after mount so SSR and initial hydration always match
    useEffect(() => {
        try {
            const savedOpen = localStorage.getItem('blogSidebarOpen');
            if (savedOpen !== null) {
                const openVal = savedOpen === 'true';
                isDesktopOpenRef.current = openVal;
                setIsDesktopSidebarOpen(openVal);
            }
            const savedNum = localStorage.getItem('blogTocNumbering');
            if (savedNum !== null) {
                setShowNumbering(savedNum === 'true');
            }
        } catch {
            /* storage unavailable */
        }
    }, []);

    useEffect(() => {
        isDesktopOpenRef.current = isDesktopSidebarOpen;
        const layoutContainer = document.querySelector('.blog-layout-container');
        const sidebarElement = sidebarRef.current;
        if (layoutContainer) {
            layoutContainer.classList.toggle('desktop-sidebar-closed', !isDesktopSidebarOpen);
        }
        if (sidebarElement) {
            sidebarElement.classList.toggle('closed', !isDesktopSidebarOpen);
        }
    }, [isDesktopSidebarOpen]);

    useEffect(() => {
        return () => {
            if (typeof document !== 'undefined') {
                document.body.style.overflow = '';
            }
        };
    }, []);

    const getHeaderOffset = useCallback((): number => {
        if (typeof window === 'undefined') return 92;
        const navHeight = document.querySelector('nav')?.getBoundingClientRect().height;
        if (navHeight && Number.isFinite(navHeight) && navHeight > 40) {
            return Math.round(navHeight) + 24;
        }
        const raw = getComputedStyle(document.documentElement).getPropertyValue('--header-height');
        const parsed = parseInt(raw, 10);
        return (Number.isFinite(parsed) ? parsed : 68) + 24;
    }, []);

    // Update active TOC link directly on DOM nodes without triggering React re-renders on scroll
    const applyActiveHeadingDom = useCallback((nextHeadingId: string, allowSidebarAutoScroll: boolean) => {
        activeHeadingRef.current = nextHeadingId;

        for (const list of [desktopTocListRef.current, mobileTocListRef.current]) {
            if (!list) continue;
            list.querySelectorAll('.active').forEach((item) => item.classList.remove('active'));
            const activeLink = list.querySelector<HTMLElement>(`a[href="#${CSS.escape(nextHeadingId)}"]`);
            if (activeLink) {
                activeLink.classList.add('active');
                activeLink.closest('.toc-item')?.classList.add('active');
            }
        }

        if (
            !allowSidebarAutoScroll ||
            !isDesktopOpenRef.current ||
            isPointerInSidebarRef.current ||
            (typeof performance !== 'undefined' && performance.now() - lastManualSidebarScrollRef.current < 2000) ||
            (typeof window !== 'undefined' && window.innerWidth < 1200)
        ) {
            return;
        }

        const container = sidebarContentRef.current;
        const list = desktopTocListRef.current;
        if (!container || !list || container.scrollHeight <= container.clientHeight + 2) return;

        const activeElement = list.querySelector<HTMLElement>(`a[href="#${CSS.escape(nextHeadingId)}"]`);
        if (!activeElement) return;

        // Compute activeElement top relative to sidebarContentRef using layout offsets (no getBoundingClientRect reflow)
        let offsetTopInContainer = 0;
        let cur: HTMLElement | null = activeElement;
        while (cur && cur !== container) {
            offsetTopInContainer += cur.offsetTop;
            cur = cur.offsetParent as HTMLElement | null;
        }
        const elemBottom = offsetTopInContainer + activeElement.offsetHeight;
        const viewTop = container.scrollTop;
        const viewBottom = viewTop + container.clientHeight;

        if (offsetTopInContainer < viewTop + 16) {
            if (typeof performance !== 'undefined') {
                programmaticSidebarScrollUntilRef.current = performance.now() + 120;
            }
            container.scrollTop = Math.max(0, offsetTopInContainer - 16);
        } else if (elemBottom > viewBottom - 16) {
            if (typeof performance !== 'undefined') {
                programmaticSidebarScrollUntilRef.current = performance.now() + 120;
            }
            container.scrollTop = elemBottom - container.clientHeight + 16;
        }
    }, []);

    // Cache heading document Y positions on mount/resize and track window.scrollY passively in rAF
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const contentArea = document.querySelector<HTMLElement>('.blog-post-container');
        if (!contentArea) return;

        const measureHeadings = () => {
            const els = Array.from(contentArea.querySelectorAll<HTMLElement>('h2[id], h3[id], h4[id]'));
            const scrollY = window.scrollY;
            cachedHeaderOffsetRef.current = getHeaderOffset();
            cachedPageBottomRef.current = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
            headingOffsetsRef.current = els
                .filter((el) => Boolean(el.id))
                .map((el) => ({
                    id: el.id,
                    top: el.getBoundingClientRect().top + scrollY,
                }))
                .sort((a, b) => a.top - b.top);
        };

        const syncFromScroll = (allowAutoScroll: boolean) => {
            const scrollY = window.scrollY;
            const nextBackToTop = scrollY > 600;
            if (nextBackToTop !== showBackToTopRef.current) {
                showBackToTopRef.current = nextBackToTop;
                setShowBackToTop(nextBackToTop);
            }

            const offsets = headingOffsetsRef.current;
            if (offsets.length === 0 || scrollY < 100) {
                if (activeHeadingRef.current !== TOP_LINK_ID) {
                    applyActiveHeadingDom(TOP_LINK_ID, allowAutoScroll);
                }
                return;
            }

            const pageBottom = cachedPageBottomRef.current;
            let nextId = TOP_LINK_ID;
            if (pageBottom > 0 && scrollY >= pageBottom - 12) {
                nextId = offsets[offsets.length - 1].id;
            } else {
                const cursor = scrollY + cachedHeaderOffsetRef.current + 48;
                for (let i = 0; i < offsets.length; i++) {
                    if (offsets[i].top <= cursor) {
                        nextId = offsets[i].id;
                    } else {
                        break;
                    }
                }
            }

            if (nextId !== activeHeadingRef.current) {
                applyActiveHeadingDom(nextId, allowAutoScroll);
            }
        };

        measureHeadings();
        applyActiveHeadingDom(activeHeadingRef.current, false);
        syncFromScroll(false);

        let rafId = 0;
        const onScroll = () => {
            if (rafId) return;
            rafId = window.requestAnimationFrame(() => {
                rafId = 0;
                syncFromScroll(true);
            });
        };

        let resizeTimer: ReturnType<typeof setTimeout> | null = null;
        const scheduleMeasure = () => {
            if (resizeTimer) clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                measureHeadings();
                syncFromScroll(false);
            }, 150);
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', scheduleMeasure, { passive: true });

        let ro: ResizeObserver | null = null;
        if (typeof ResizeObserver !== 'undefined') {
            ro = new ResizeObserver(scheduleMeasure);
            ro.observe(contentArea);
        }

        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', scheduleMeasure);
            if (rafId) window.cancelAnimationFrame(rafId);
            if (resizeTimer) clearTimeout(resizeTimer);
            ro?.disconnect();
        };
    }, [tableOfContents, getHeaderOffset, applyActiveHeadingDom]);

    const toggleDesktopSidebar = useCallback(() => {
        setIsDesktopSidebarOpen((prev) => {
            const newState = !prev;
            try {
                localStorage.setItem('blogSidebarOpen', String(newState));
            } catch {
                /* ignore */
            }
            return newState;
        });
    }, []);

    const toggleMobileToc = useCallback(() => {
        setIsMobileTocOpen((prev) => {
            const nextState = !prev;
            if (typeof document !== 'undefined') {
                document.body.style.overflow = nextState ? 'hidden' : '';
            }
            return nextState;
        });
    }, []);

    const closeMobileToc = useCallback(() => {
        setIsMobileTocOpen(false);
        if (typeof document !== 'undefined') {
            document.body.style.overflow = '';
        }
    }, []);

    const scrollToTop = useCallback(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        applyActiveHeadingDom(TOP_LINK_ID, false);
        closeMobileToc();
    }, [applyActiveHeadingDom, closeMobileToc]);

    const scrollToElement = useCallback(
        (slug: string) => {
            if (slug === TOP_LINK_ID) {
                scrollToTop();
                return;
            }
            const element = document.getElementById(slug);
            if (element) {
                const offset = getHeaderOffset();
                const elementTop = element.getBoundingClientRect().top + window.scrollY;
                window.scrollTo({ top: Math.max(0, elementTop - offset), behavior: 'smooth' });
                applyActiveHeadingDom(slug, false);
                closeMobileToc();
            }
        },
        [getHeaderOffset, scrollToTop, applyActiveHeadingDom, closeMobileToc]
    );

    const handleTocClick = useCallback(
        (e: React.MouseEvent<HTMLAnchorElement>, slug: string) => {
            e.preventDefault();
            scrollToElement(slug);
        },
        [scrollToElement]
    );

    const filteredToc = React.useMemo(
        () => tableOfContents.filter((heading) => heading.level !== 1),
        [tableOfContents]
    );

    const minLevel = React.useMemo(
        () => (filteredToc.length > 0 ? Math.min(...filteredToc.map((h) => h.level)) : 2),
        [filteredToc]
    );

    const tocStructure = React.useMemo(
        () =>
            filteredToc
                .map((heading) => ({
                    slug: heading.slug || generateSlug(heading.text),
                    text: heading.text,
                    level: heading.level,
                    relativeLevel: heading.level - minLevel + 1,
                }))
                .filter((item) => item.slug),
        [filteredToc, minLevel]
    );

    const navigateSection = useCallback(
        (direction: 'next' | 'prev') => {
            const currentSlug = activeHeadingRef.current;
            const currentIndex =
                currentSlug === TOP_LINK_ID
                    ? -1
                    : tocStructure.findIndex((item) => item.slug === currentSlug);

            if (direction === 'next') {
                const nextIndex = Math.min(tocStructure.length - 1, currentIndex === -1 ? 0 : currentIndex + 1);
                if (nextIndex >= 0 && tocStructure[nextIndex]) {
                    scrollToElement(tocStructure[nextIndex].slug);
                }
            } else {
                if (currentIndex === 0) {
                    scrollToTop();
                } else if (currentIndex > 0 && tocStructure[currentIndex - 1]) {
                    scrollToElement(tocStructure[currentIndex - 1].slug);
                }
            }
        },
        [tocStructure, scrollToElement, scrollToTop]
    );

    const toggleNumbering = useCallback(() => {
        setShowNumbering((prev) => {
            const newState = !prev;
            try {
                localStorage.setItem('blogTocNumbering', String(newState));
            } catch {
                /* ignore */
            }
            return newState;
        });
    }, []);

    const markManualSidebarScroll = useCallback(() => {
        if (typeof performance !== 'undefined') {
            lastManualSidebarScrollRef.current = performance.now();
        }
    }, []);

    const handleSidebarScroll = useCallback(() => {
        if (typeof performance !== 'undefined') {
            const now = performance.now();
            if (now < programmaticSidebarScrollUntilRef.current) {
                return;
            }
            lastManualSidebarScrollRef.current = now;
        }
    }, []);

    const renderTocList = useCallback(
        (listRef: React.RefObject<HTMLUListElement | null>) => (
            <ul className={`toc-list ${showNumbering ? 'numbered' : ''}`} ref={listRef}>
                <li key="top" className="toc-item level-1 top-link active">
                    <a
                        href={`#${TOP_LINK_ID}`}
                        className="toc-link top-link active"
                        onClick={(e) => handleTocClick(e, TOP_LINK_ID)}
                    >
                        <Home size={15} className="toc-link-icon" aria-hidden="true" />
                        <span>{postTitle || 'Introduction'}</span>
                    </a>
                </li>

                {tocStructure.map((item) => (
                    <li
                        key={item.slug}
                        className={`toc-item level-${item.relativeLevel}`}
                        style={{ '--level-indent': `${(item.level - minLevel) * 16}px` } as React.CSSProperties}
                    >
                        <a
                            href={`#${item.slug}`}
                            className="toc-link"
                            onClick={(e) => handleTocClick(e, item.slug)}
                        >
                            <span>{item.text}</span>
                        </a>
                    </li>
                ))}
            </ul>
        ),
        [tocStructure, handleTocClick, postTitle, showNumbering, minLevel]
    );

    return (
        <>
            <aside
                ref={sidebarRef}
                id="blog-sidebar"
                className={`blog-sidebar mobile-hidden ${isDesktopSidebarOpen ? '' : 'closed'}`}
                aria-label="Article Index"
                onPointerEnter={() => {
                    isPointerInSidebarRef.current = true;
                }}
                onPointerLeave={() => {
                    isPointerInSidebarRef.current = false;
                }}
            >
                <div className="sidebar-header">
                    <div className="toc-navigation sidebar-header-nav">
                        <button onClick={() => navigateSection('prev')} aria-label="Previous Section" title="Previous Section">
                            <IconPageTurnPrev />
                        </button>
                        <span className="toc-nav-label">Sections</span>
                        <button onClick={() => navigateSection('next')} aria-label="Next Section" title="Next Section">
                            <IconPageTurnNext />
                        </button>
                    </div>
                    <button
                        type="button"
                        className="sidebar-toggle-button"
                        onClick={toggleDesktopSidebar}
                        aria-label={isDesktopSidebarOpen ? 'Collapse Index' : 'Expand Index'}
                        aria-expanded={isDesktopSidebarOpen}
                        aria-controls="blog-sidebar"
                        title={isDesktopSidebarOpen ? 'Collapse' : 'Expand'}
                    >
                        <ChevronsLeft className="close-icon" />
                        <ChevronsRight className="open-icon" />
                    </button>
                </div>
                <div
                    className="sidebar-content"
                    ref={sidebarContentRef}
                    onWheel={markManualSidebarScroll}
                    onScroll={handleSidebarScroll}
                    onTouchMove={markManualSidebarScroll}
                >
                    {tableOfContents.length > 0 ? (
                        <nav aria-label="Article Sections">{renderTocList(desktopTocListRef)}</nav>
                    ) : (
                        <nav aria-label="Article Sections">
                            {renderTocList(desktopTocListRef)}
                            <p className="toc-empty">No sections found.</p>
                        </nav>
                    )}
                </div>
                <div className="sidebar-footer">
                    <button onClick={scrollToTop} className="sidebar-footer-link" title="Scroll to Top" aria-label="Scroll to Top">
                        <IconOrnateUpArrow width={15} height={15} aria-hidden="true" />
                        <span>Top</span>
                    </button>
                    <button
                        onClick={toggleNumbering}
                        className="sidebar-footer-link numbering-toggle-btn"
                        aria-pressed={showNumbering}
                        title={showNumbering ? 'Hide Section Numbers' : 'Show Section Numbers'}
                        aria-label={showNumbering ? 'Hide Section Numbers' : 'Show Section Numbers'}
                    >
                        <Hash size={15} aria-hidden="true" />
                        <span>{showNumbering ? 'No #' : 'Num'}</span>
                    </button>
                    <Link href="/blog" className="sidebar-footer-link" title="All Entries" aria-label="All Entries">
                        <IconOrnateList width={15} height={15} aria-hidden="true" />
                        <span>All</span>
                    </Link>
                </div>
            </aside>

            {tableOfContents.length > 0 && (
                <button
                    type="button"
                    className="mobile-toc-toggle-button"
                    onClick={toggleMobileToc}
                    aria-label="Open Table of Contents"
                    aria-expanded={isMobileTocOpen}
                    aria-controls="mobile-toc-overlay"
                >
                    <BookOpen size={22} />
                </button>
            )}

            {isMobileTocOpen && (
                <div
                    className="mobile-toc-backdrop"
                    onClick={closeMobileToc}
                    aria-hidden="true"
                />
            )}

            <div
                ref={mobileOverlayRef}
                id="mobile-toc-overlay"
                className={`mobile-toc-overlay ${isMobileTocOpen ? 'visible' : ''}`}
                role="dialog"
                aria-modal="true"
                aria-labelledby="mobile-toc-title"
                inert={!isMobileTocOpen}
            >
                <div className="mobile-toc-header">
                    <h2 id="mobile-toc-title" className="mobile-toc-title">
                        Sections
                    </h2>
                    <button onClick={closeMobileToc} className="mobile-toc-close" aria-label="Close Table of Contents">
                        <X size={20} />
                    </button>
                </div>
                <div className="mobile-toc-content">
                    <div className="toc-navigation mobile-toc-navigation">
                        <button onClick={() => navigateSection('prev')} aria-label="Previous Section" title="Previous Section">
                            <IconPageTurnPrev />
                        </button>
                        <span className="toc-nav-label">Jump Section</span>
                        <button onClick={() => navigateSection('next')} aria-label="Next Section" title="Next Section">
                            <IconPageTurnNext />
                        </button>
                    </div>
                    <nav aria-label="Article Sections Mobile">{renderTocList(mobileTocListRef)}</nav>
                </div>
                <div className="mobile-toc-footer">
                    <button onClick={scrollToTop} className="sidebar-footer-link" title="Scroll to Top">
                        <IconOrnateUpArrow width={15} height={15} aria-hidden="true" />
                        <span>Top</span>
                    </button>
                    <button
                        onClick={toggleNumbering}
                        className="sidebar-footer-link numbering-toggle-btn"
                        aria-pressed={showNumbering}
                        title={showNumbering ? 'Hide Section Numbers' : 'Show Section Numbers'}
                    >
                        <Hash size={15} aria-hidden="true" />
                        <span>{showNumbering ? 'Hide #' : 'Show #'}</span>
                    </button>
                    <Link href="/blog" className="sidebar-footer-link" onClick={closeMobileToc}>
                        <IconOrnateList width={15} height={15} aria-hidden="true" />
                        <span>All</span>
                    </Link>
                </div>
            </div>

            <ScrollToTop type="blog" scrollToTop={scrollToTop} showBackToTop={showBackToTop} />
        </>
    );
});

BlogSidebarClient.displayName = 'BlogSidebarClient';
export default BlogSidebarClient;
