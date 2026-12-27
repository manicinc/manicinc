// ProjectCarousel.tsx — FINAL REFINED: Enhanced image fitting, metadata, shadows, blur, terminal controls, styling

"use client";

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { cardThumb } from '@/lib/thumbs';
import { ArrowLeft, ArrowRight, Clock, EyeOff, Github, ExternalLink, Star, GitFork } from 'lucide-react';
import { Project } from '@/types/project'; // Assuming this type definition exists
// Use lazy-loaded motion for better performance
import { motion, AnimatePresence } from '@/components/LazyMotion';
import { AsciiArtPlaceholder } from '@/lib/asciiPlaceholders'; // Assuming this component exists
interface Props {
  projects: Project[];
}

// Helper to sanitize individual internal route segments
const safePathSegment = (raw: string | undefined | null): string => {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  return trimmed ? encodeURIComponent(trimmed) : '';
};

// Helper to validate external http/https URLs before rendering anchor hrefs
const safeExternalHref = (raw: string | undefined | null): string | null => {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
};

// Helper to safely parse numeric stats (handles 'k', 'm', commas)
const parseNumericStat = (value: string | number | undefined): number => {
  if (typeof value === 'number') return value;
  if (!value || typeof value !== 'string') return 0;
  const cleanedValue = value.toLowerCase().trim().replace(/,/g, '');
  let num = parseFloat(cleanedValue);
  if (isNaN(num)) return 0;
  if (cleanedValue.endsWith('k')) num *= 1000;
  else if (cleanedValue.endsWith('m')) num *= 1000000;
  return Math.round(num); // Return whole numbers for display
};

// Helper to find specific stats in the project data
const getStatValue = (project: Project | null | undefined, statName: string): number => {
  if (!project?.stats) return 0;
  const possibleLabels = [statName.toLowerCase(), `github ${statName}`.toLowerCase()];
  for (const label of possibleLabels) {
    const stat = project.stats.find(st => st?.label?.trim().toLowerCase() === label);
    if (stat && typeof stat.value !== 'undefined') {
      return parseNumericStat(stat.value);
    }
  }
  return 0;
};

// Animation variants for Framer Motion
const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? '100%' : '-100%',
    opacity: 0,
    scale: 0.95, // Add subtle scale effect
  }),
  center: {
    zIndex: 1,
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    zIndex: 0,
    x: direction < 0 ? '100%' : '-100%',
    opacity: 0,
    scale: 0.95, // Add subtle scale effect
  })
};

const transitionConfig = {
  x: { type: "spring" as const, stiffness: 300, damping: 35 }, // Tweaked spring physics
  opacity: { duration: 0.3 },
  scale: { duration: 0.3 }
};

const ProjectCarousel: React.FC<Props> = ({ projects = [] }) => {
  const [[activeIndex, direction], setActiveIndexState] = useState<[number, number]>([0, 0]);
  const [hasMoreThanOne, setHasMoreThanOne] = useState(false);
  const [isImageLoading, setIsImageLoading] = useState(true); // Track image load state
  const [thumbFailed, setThumbFailed] = useState(false);

  // Keep initial slide deterministic (index 0) for LCP, and clamp activeIndex if projects shrink
  useEffect(() => {
    setHasMoreThanOne(projects.length > 1);
    setActiveIndexState((prev) => (projects.length > 0 && prev[0] >= projects.length ? [0, 0] : prev));
  }, [projects]);

  // Reset image loading and thumbnail fallback state when slide changes
  useEffect(() => {
    setIsImageLoading(true);
    setThumbFailed(false);
  }, [activeIndex, projects]);

  // Pagination logic
  const paginate = useCallback((newDirection: number) => {
    if (!hasMoreThanOne) return;
    setActiveIndexState(prev => {
      let nextIndex = prev[0] + newDirection;
      if (nextIndex < 0) {
        nextIndex = projects.length - 1;
      } else if (nextIndex >= projects.length) {
        nextIndex = 0;
      }
      return [nextIndex, newDirection];
    });
  }, [hasMoreThanOne, projects.length]);

  const next = useCallback(() => paginate(1), [paginate]);
  const prev = useCallback(() => paginate(-1), [paginate]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        // Prevent scrolling or other default actions
        const target = event.target as HTMLElement;
        // Ignore if user is typing in an input field
        if (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;

        event.preventDefault();
        event.key === "ArrowLeft" ? prev() : next();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [next, prev]); // Dependencies for keyboard nav

  if (!projects || projects.length === 0) {
    // Optional: Render a loading state or message if needed
    return <div className="project-carousel-container empty">No projects to display.</div>;
  }


  const safeIndex = Math.min(activeIndex, projects.length - 1);
  const activeProject = projects[safeIndex];
  if (!activeProject) return null;

  const isDraft = activeProject.draft === true;
  const year = activeProject.date ? new Date(activeProject.date).getFullYear() : null;
  const stars = getStatValue(activeProject, 'Stars');
  const forks = getStatValue(activeProject, 'Forks');
  const imageSrc = activeProject.image || null;
  const thumbSrc = imageSrc ? cardThumb(imageSrc) : null;
  const resolvedImageSrc = imageSrc ? (!thumbFailed && thumbSrc ? thumbSrc : imageSrc) : null;
  const categorySegment = safePathSegment(activeProject.category?.toLowerCase());
  const slugSegment = safePathSegment(activeProject.slug);
  const linkUrl = categorySegment && slugSegment ? `/projects/${categorySegment}/${slugSegment}` : null;
  const liveHref = !isDraft ? safeExternalHref(activeProject.link) : null;
  const githubHref = !isDraft ? safeExternalHref(activeProject.github) : null;

  const handleImageLoad = () => setIsImageLoading(false);
  const handleImageError = () => {
    if (!thumbFailed && thumbSrc && thumbSrc !== imageSrc) {
      setThumbFailed(true);
      return;
    }
    setIsImageLoading(false);
    console.error(`Failed to load carousel image: ${imageSrc}`);
  };

  return (
    <div className="project-carousel-wrapper">
      <div className="project-carousel-container">
        <div className="carousel-content-wrapper">
          <AnimatePresence initial={false} custom={direction} mode="wait">
            <motion.div
              key={activeIndex + (isDraft ? '-draft' : '')} // Key changes for draft status
              custom={direction}
              variants={slideVariants}
              initial="enter" animate="center" exit="exit"
              transition={transitionConfig}
              className={`project-carousel-slide ${isDraft ? 'is-draft' : ''}`} // is-draft class triggers CSS
            >
              {/* Card container */}
              <div className="slide-content-card">

                {/* SHARP "COMING SOON" Overlay - Renders on top of blurred content for drafts */}
                {isDraft && (
                    <div className="draft-coming-soon-overlay">
                         <span className="draft-coming-soon-text">INTERNAL R&amp;D</span>
                    </div>
                )}

                {/* Media Preview Area - Content inside gets blurred via CSS if draft */}
                <div className="media-preview">
                  {/* Render image or placeholder regardless of draft status */}
                  {resolvedImageSrc ? (
                    <div className={`media-box ${isImageLoading ? 'loading' : ''}`}>
                      <Image src={resolvedImageSrc} alt={`${activeProject.title} preview`} fill sizes="(max-width: 768px) 90vw, (max-width: 1200px) 40vw, 380px" style={{ objectFit: 'contain' }} className="media-img" onLoad={handleImageLoad} onError={handleImageError} priority={safeIndex === 0} fetchPriority={safeIndex === 0 ? 'high' : 'auto'} loading={safeIndex === 0 ? 'eager' : 'lazy'} decoding="async"/>
                      {isImageLoading && <div className="media-loader"></div>}
                    </div>
                  ) : (
                    <div className="ascii-box">
                      <AsciiArtPlaceholder height="100%" width="100%" animate={true} className="ascii-placeholder" />
                    </div>
                  )}
                   {/* Banners - Only show OSS if NOT draft */}
                   {/* Note: Banners might be slightly blurred by parent blur filter */}
                  {activeProject.github && !isDraft && ( <div className="status-banner oss-banner"> <Github size={11} strokeWidth={2} /> Open Source </div> )}
                   {/* Removed draft banner as overlay handles it */}
                </div>

                {/* Text & Metadata Area - Content inside gets blurred via CSS if draft */}
                <div className="slide-body">
                  <div className="slide-headline">
                    {/* Always render category and year */}
                    {activeProject.category && <span className="slide-category">{activeProject.category}</span>}
                    {year && <span className="slide-year"><Clock size={10} strokeWidth={1.5} /> {year}</span>}
                  </div>

                  {/* Always render title */}
                  <h3 className="slide-title text-shadow-glow">{activeProject.title}</h3>

                  {/* **FIXED:** Always render description if it exists */}
                  {activeProject.description && (
                    <p className="slide-description">{activeProject.description}</p>
                  )}
                  {/* Add placeholder if no description and draft */}
                  {isDraft && !activeProject.description && (
                    <p className="slide-description placeholder-text">Internal R&amp;D summary.</p>
                  )}

                  {/* **FIXED:** Always render Metrics wrapper */}
                  <div className="slide-metrics">
                    {/* Always render stats if they exist */}
                    {(stars > 0 || forks > 0) && (
                      <div className="slide-stats">
                        {stars > 0 && <span><Star size={11} strokeWidth={1.5} /> {stars.toLocaleString()}</span>}
                        {forks > 0 && <span><GitFork size={11} strokeWidth={1.5} /> {forks.toLocaleString()}</span>}
                      </div>
                    )}
                    {/* Always render tags if they exist */}
                    {activeProject.tags && activeProject.tags.length > 0 && (
                      <div className="slide-tags">
                        {activeProject.tags.slice(0, 3).map(tag => ( <span key={tag} className="tag-chip">{tag}</span> ))}
                        {activeProject.tags.length > 3 && <span className="tag-chip more-tags">...</span>}
                      </div>
                    )}
                  </div>
                  {/* Action Buttons - Disabled via CSS/TSX for drafts */}
                  {/* Action Buttons - Always shown, disabled via CSS/TSX for drafts or missing links */}
                  <div className="slide-actions">
                    {/* Only real links render: no disabled icon-only squares */}
                    {!isDraft && linkUrl && (
                      <Link href={linkUrl} prefetch={false} className="slide-action slide-action-primary">
                        Case Study <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
                      </Link>
                    )}
                    {liveHref && (
                      <a href={liveHref} target="_blank" rel="noopener noreferrer" className="slide-action">
                        <ExternalLink size={15} strokeWidth={2} aria-hidden="true" /> Open Live Product
                      </a>
                    )}
                    {githubHref && (
                      <a href={githubHref} target="_blank" rel="noopener noreferrer" className="slide-action">
                        <Github size={15} strokeWidth={2} aria-hidden="true" /> Source Code
                      </a>
                    )}
                  </div>

                </div> {/* End slide-body */}
              </div> {/* End slide-content-card */}
            </motion.div>
          </AnimatePresence>
        </div> {/* End carousel-content-wrapper */}
      </div> {/* End project-carousel-container */}

      {/* Terminal Controls */}
      {hasMoreThanOne && (
        <div className="project-carousel-controls neon-terminal">
          <button onClick={prev} aria-label="Previous Project" className="terminal-btn prev-btn"> <span className="scanline"></span> <ArrowLeft size={16} /> PREV<span className="cursor">_</span> </button>
          <div className="terminal-divider">::</div>
          <button onClick={next} aria-label="Next Project" className="terminal-btn next-btn"> <span className="scanline"></span> NEXT <ArrowRight size={16} /><span className="cursor">_</span> </button>
        </div>
      )}
    </div> // End project-carousel-wrapper
  );
};

export default ProjectCarousel;
