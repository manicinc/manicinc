// src/components/HeroSection.tsx
// V9 - Definitive Quote Fix (useEffect depends only on mount) + V6 Styles

'use client';
import React, { useState, useEffect, useCallback, useRef } from "react";
import { cardThumb } from '@/lib/thumbs';
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight, Rabbit, ArrowUp, FileText, FolderGit2, RefreshCw } from 'lucide-react'; // Corrected Icons
import AsciiArtPlaceholder from "../lib/asciiPlaceholders"; // Ensure path is correct
import { HeroFeedItem } from "@/types/common"; // Ensure path is correct



// --- Dynamic Quote System ---
const LOCAL_STORAGE_KEY = 'manicAgencyHeroVisitData';
interface VisitData {
  count: number;
  lastVisitTimestamp: number;
  lastQuote?: string;
}
const quoteCategories = {
    FIRST_VISIT: ["Welcome. The looking-glass shimmers.", "Connection established. Observe.", "System initializing...", "The rabbit hole awaits.", "Consciousness detected.", "Console ready.", "Perception calibrated.", "Doors opening...", "Dreamer or dream?", "First step taken."],
    SECOND_VISIT_EXCLUSIVE: ["You've been down this path before, haven't you?", "This digital echo... it recognizes you.", "Return signature verified.", "Memory fragments accessed."],
    RETURNING_VISIT_GENERAL: ["Welcome back. Architecture remembers.", "Familiar territory?", "The rabbit hole deepens.", "Persistence logged.", "System adapting.", "Curiosity commended.", "Crossroads of logic and mania.", "Return signature detected.", "Through the looking-glass again."],
    GENERAL_MYSTICAL: ["We craft the code that dreams.", "Elegant design, emergent intelligence.", "Building the future, one algorithm.", "Ghost in the machine: Purposed.", "Reality: A persistent simulation.", "Glitches: Errors or whispers?", "Beyond the UI: Art of the possible.", "Tears in rain... Architecture endures.", "The street finds its own uses.", "Turtles all the way down.", "Real life? Fantasy? We blur lines.", "Moments lost? Not if backed up.", "Curiouser and curiouser...", "Forward is through the looking-glass.", "Six impossible things before breakfast."],
};
const allGeneralQuotes = Array.from(new Set([...quoteCategories.RETURNING_VISIT_GENERAL, ...quoteCategories.GENERAL_MYSTICAL]));

const getRandomQuote = (quotes: string[], currentQuote?: string): string => {
    if (!quotes || quotes.length === 0) return "[STATIC]";
    if (quotes.length === 1) return quotes[0];
    let newQuote: string; let attempts = 0;
    const maxAttempts = quotes.length * 3;
    do {
        newQuote = quotes[Math.floor(Math.random() * quotes.length)]; attempts++;
    } while (newQuote === currentQuote && attempts < maxAttempts);
    if (newQuote === currentQuote && quotes.length > 1) {
        const currentIndex = quotes.indexOf(currentQuote ?? '');
        newQuote = quotes[(currentIndex + 1) % quotes.length];
    }
    return newQuote;
};
const QUOTE_GLITCH_DURATION_MS = 500;

// --- Helper ---
const maxTerminalChars = 36;
const abbreviateText = (text: string, maxLength: number = maxTerminalChars): string => { if (!text || text.length <= maxLength) return text || ''; return text.substring(0, maxLength - 1) + '…'; };

// --- Props ---
interface HeroSectionProps { featuredItems: HeroFeedItem[]; }

// --- Component ---
export function HeroSection({ featuredItems = [] }: HeroSectionProps) {
    const router = useRouter();
    // The console's visit count is not kept on the device: it is not strictly necessary, and the only choices the site
    // asks for are about analytics. Every visit starts the console as a first visit.
    const getStorageItem = useCallback((_key: string): string | null => null, []);
    const setStorageItem = useCallback((_key: string, _value: string): void => {}, []);
    const [currentQuote, setCurrentQuote] = useState<string>("Console ready."); // Rendered by the server: no blank first paint
    const currentQuoteRef = useRef<string>("Console ready."); // Ref to track current quote for click handler
    const [mounted, setMounted] = useState(false);
    const [glitchingQuote, setGlitchingQuote] = useState(false);
    const [decryptingLink, setDecryptingLink] = useState<string | null>(null);
    const firstTerminalFile = featuredItems?.length ? `${featuredItems[0].type === 'blog' ? 'LOG' : 'PRJ'}_${featuredItems[0].slug?.toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'unknown'}.dat` : "no_signals_detected";
    const [terminalText, setTerminalText] = useState<string>(abbreviateText(firstTerminalFile)); // server HTML shows the first file, no boot text
    // Note: Cursor blinking is now CSS-only to prevent re-renders
    const [isDecryptingTerminal, setIsDecryptingTerminal] = useState<boolean>(false);
    const terminalRef = useRef<HTMLDivElement>(null);
    const cycleIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const decryptIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const glitchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => { setMounted(true); }, []);

    // --- **DEFINITIVELY FIXED Quote Logic (Load Once, Click Change ONLY)** ---

    // Memoized function to change quote and trigger glitch
    const triggerQuoteChange = useCallback((newQuote: string) => {
        // Use functional state update to avoid depending on currentQuote
        setCurrentQuote(prevQuote => {
            // Prevent setting the exact same quote again unless it's the initial load placeholder
            if (newQuote === prevQuote && prevQuote !== " ") {
                return prevQuote;
            }

            // Update the ref for the click handler
            currentQuoteRef.current = newQuote;

            setGlitchingQuote(true);

            if (glitchTimeoutRef.current) clearTimeout(glitchTimeoutRef.current);
            glitchTimeoutRef.current = setTimeout(() => {
                setGlitchingQuote(false);
            }, QUOTE_GLITCH_DURATION_MS);

            // Update last quote shown in localStorage
            try {
                const storedData = getStorageItem(LOCAL_STORAGE_KEY);
                const visitData: VisitData = storedData ? JSON.parse(storedData) : { count: 0, lastVisitTimestamp: 0 };
                visitData.lastQuote = newQuote;
                setStorageItem(LOCAL_STORAGE_KEY, JSON.stringify(visitData));
            } catch (e) { console.error("LS error (update lastQuote):", e); }

            return newQuote;
        });
    }, [getStorageItem, setStorageItem]); // Only depend on storage functions, not currentQuote

    // Effect for **INITIAL** quote selection **ONLY**
    useEffect(() => {
        // This effect now ONLY depends on 'mounted'. It will run exactly ONCE.
        if (!mounted) return;

        let initialQuote = "";
        let visitData: VisitData = { count: 0, lastVisitTimestamp: 0 };
        let lastQuoteFromStorage: string | undefined = undefined;

        try {
            const storedData = getStorageItem(LOCAL_STORAGE_KEY);
            if (storedData) {
                visitData = JSON.parse(storedData);
                visitData.count = Number(visitData.count) || 0;
                visitData.lastVisitTimestamp = Number(visitData.lastVisitTimestamp) || 0;
                lastQuoteFromStorage = visitData.lastQuote;
                const now = Date.now();
                const timeSinceLastVisit = now - visitData.lastVisitTimestamp;
                const oneMinute = 60 * 1000;

                if (visitData.count === 0) {
                    initialQuote = getRandomQuote(quoteCategories.FIRST_VISIT);
                    visitData.count = 1;
                } else if (visitData.count === 1 && timeSinceLastVisit > oneMinute) {
                    initialQuote = getRandomQuote(quoteCategories.SECOND_VISIT_EXCLUSIVE, lastQuoteFromStorage);
                    visitData.count = 2;
                } else {
                    initialQuote = getRandomQuote(allGeneralQuotes, lastQuoteFromStorage);
                    visitData.count += 1;
                }
                visitData.lastVisitTimestamp = now;
                // Update storage with new count/timestamp, but clear lastQuote (it gets set in triggerQuoteChange)
                setStorageItem(LOCAL_STORAGE_KEY, JSON.stringify(visitData)); // keeps lastQuote from the earlier visit
            } else {
                initialQuote = getRandomQuote(quoteCategories.FIRST_VISIT);
                visitData = { count: 1, lastVisitTimestamp: Date.now(), lastQuote: undefined };
                setStorageItem(LOCAL_STORAGE_KEY, JSON.stringify(visitData));
            }
        } catch (error) {
            console.error("LS error (initial quote):", error);
            initialQuote = getRandomQuote(quoteCategories.FIRST_VISIT);
            // Note: Storage operations are consent-aware through helper functions
        }

        // The server-rendered quote stays on load (no swap or glitch after paint); a click cycles quotes.
        void initialQuote;

        // **NO INTERVAL TIMER IS SET HERE**

        return () => {
            if (glitchTimeoutRef.current) clearTimeout(glitchTimeoutRef.current);
        };
    // **CRITICAL FIX: Only depend on 'mounted' to prevent infinite loops**
    }, [mounted]);

    // Click handler for Manual Quote Change
    const handleQuoteClick = useCallback(() => {
        const newQuote = getRandomQuote(allGeneralQuotes, currentQuoteRef.current);
        triggerQuoteChange(newQuote); // Trigger change + glitch
    }, [triggerQuoteChange]); // No need to depend on currentQuote anymore

    // --- Terminal Logic (respects prefers-reduced-motion) ---
    const startTitleCycle = useCallback(() => { if (cycleIntervalRef.current) clearInterval(cycleIntervalRef.current); if (decryptIntervalRef.current) clearInterval(decryptIntervalRef.current); if (!featuredItems?.length) { setTerminalText(abbreviateText("feed_offline::no_items")); setIsDecryptingTerminal(false); return; } const files = featuredItems.map(item => { const typePrefix = item.type === 'blog' ? 'LOG' : 'PRJ'; const safeSlug = item.slug?.toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'unknown'; return `${typePrefix}_${safeSlug}.dat`; }); let currentIndex = 0; const cycleToNextFile = () => { if (decryptIntervalRef.current) clearInterval(decryptIntervalRef.current); setTerminalText(abbreviateText(files[currentIndex])); setIsDecryptingTerminal(false); currentIndex = (currentIndex + 1) % files.length; }; cycleToNextFile(); if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return; cycleIntervalRef.current = setInterval(cycleToNextFile, 6000); }, [featuredItems]);
    useEffect(() => {
        if (!mounted) return;
        const cleanup = () => {
            if (cycleIntervalRef.current) clearInterval(cycleIntervalRef.current);
            if (decryptIntervalRef.current) clearInterval(decryptIntervalRef.current);
        };
        // Removed: cursor interval that caused re-renders every 530ms
        // Cursor now blinks via CSS animation only
        if (!featuredItems?.length) {
            setTerminalText(abbreviateText("no_signals_detected"));
            setIsDecryptingTerminal(false);
            return cleanup;
        }
        setIsDecryptingTerminal(false);
        startTitleCycle();
        return () => {
            cleanup();
        };
    }, [mounted, featuredItems, startTitleCycle]);

    // --- Other Logic ---
    // Let modified clicks (Cmd/Ctrl/Shift/middle-click) open tabs natively; navigate directly on normal primary clicks
    const handleDecodeClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>, urlPath: string | null, isDraft: boolean) => {
        if (isDraft || !urlPath) { e.preventDefault(); return; }
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        if (decryptingLink === urlPath) return;
        setDecryptingLink(urlPath);
        router.push(urlPath);
    }, [decryptingLink, router]);
    // Content is visible in the server HTML: no hide-until-hydration and no staggered fade-in.
    const animationClass = (_delay = 'delay-0') => '';

    // --- Render ---
    const displayItems = featuredItems;

    return (
        <div id="hero-section" className="hero-wrapper themed hero-bottom-fade">
            {/* Backgrounds */}
            <div className="hero-bg-effects"> <div className="noise-overlay"></div> </div>
            <div className="mesh-gradient-overlay"></div>

            <div className="hero-container">
                <div className="hero-content-main compact-top">
                    {/* Clear first-person team h1 passing the first-time-visitor test */}
                    <h1 className="hero-headline">
                        We design, ship, and run production AI systems, data terminals, and software products.
                    </h1>
                    <p className="hero-lead">
                        Led by co-founders Johnny Dunn and Nathan Franc with our engineering team across Henderson and Los Angeles, we build client software from architecture to release alongside our own live platforms:{' '}
                        <Link prefetch={false} href="/projects/ai/domainhq" className="hero-inline-link">DomainHQ.ai</Link>,{' '}
                        <Link prefetch={false} href="/projects/ai/term-social" className="hero-inline-link">Term Social</Link>, and{' '}
                        <Link prefetch={false} href="/projects/ai/aiwars" className="hero-inline-link">AIWars.TV</Link>.
                    </p>
                    <ul className="hero-proof-strip" aria-label="Production operating metrics">
                        <li>
                            <Link prefetch={false} href="/projects/ai/domainhq" className="hero-proof-chip">
                                320k+ DomainHQ sales indexed
                            </Link>
                        </li>
                        <li>
                            <Link prefetch={false} href="/projects/ai/term-social" className="hero-proof-chip">
                                25 live Term Social desks
                            </Link>
                        </li>
                        <li>
                            <Link prefetch={false} href="/projects/ai/aiwars" className="hero-proof-chip">
                                148 persistent AI personas
                            </Link>
                        </li>
                        <li>
                            <Link prefetch={false} href="/team" className="hero-proof-chip">
                                Senior engineers · team@manic.agency
                            </Link>
                        </li>
                    </ul>
                </div>
                {/* Terminal & Dual Conversion CTAs */}
                <div className={`terminal-contact-row compact-row ${animationClass('delay-300')}`}>
                    <div className="terminal-container"> <div className="terminal-header"><div className="terminal-buttons"><div className="terminal-button red"></div><div className="terminal-button yellow"></div><div className="terminal-button green"></div></div><div className="terminal-label">{/* ACTIVE_FEED */} <span className="ellipsis-anim"></span></div></div> <div ref={terminalRef} className="terminal-text-area"><span className="terminal-prompt">{'>'}</span><span className={`terminal-text ${isDecryptingTerminal ? 'decrypting' : ''}`} data-text={terminalText}>{terminalText}</span><span className="terminal-cursor">_</span></div> <div className="terminal-scanline"></div> </div>
                    <div className="hero-cta-group">
                        <Link prefetch={false} href="/contact" className={`contact-btn ${animationClass('delay-350')}`}>
                            <span className="contact-btn-content">Start a Project<ArrowUpRight className="contact-btn-icon" aria-hidden="true" /></span>
                            <span className="contact-btn-glow"></span>
                        </Link>
                        <Link prefetch={false} href="/projects" className="secondary-hero-btn">
                            <span>View Shipped Systems</span>
                            <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                        <Link prefetch={false} href="/open-source" className="tertiary-hero-link">
                            Open Source
                        </Link>
                    </div>
                </div>
                {/* Featured Items */}
                 {displayItems.length > 0 && (
                     <>
                     <h2 className="sr-only">Latest projects and posts</h2>
                     <div className={`featured-items-area compact-area ${animationClass('delay-500')}`}>
                         {displayItems.map((item, index) => {
                             const isDraft = item.draft === true;
                             const url = isDraft ? '#' : item.urlPath;
                             return (
                                 <div key={item.id || index} className={`featured-item-wrapper item-${index + 1}`}>
                                     <div className={`holographic-card group ${item.type === 'blog' ? 'card-is-blog' : 'card-is-project'} ${isDraft ? 'is-draft' : ''}`}>
                                          <div className="card-header"> {item.type === 'blog' ? <FileText size={14} className="icon" /> : <FolderGit2 size={14} className="icon" />} <span className="card-type-label">{item.type === 'blog' ? 'Blog post' : 'Project'}</span> {item.category && <div className="card-category-badge">{item.category.replace(/-/g, ' ')}</div>} </div>
                                          <div className="card-image-container"> 
                                            <div className="image-link-wrapper"> 
                                              <Link prefetch={false} href={url} aria-label={item.title} onClick={(e) => handleDecodeClick(e, url, isDraft)} className={`card-image-link ${isDraft ? 'draft-disabled' : ''}`} aria-disabled={isDraft} tabIndex={isDraft ? -1 : 0}> 
                                                {item.image ? (
                                                  <div className="card-image-wrapper">
                                                    <Image 
                                                      src={cardThumb(item.image) || item.image || ''} 
                                                      alt="" 
                                                      className="card-image" 
                                                      loading={index === 0 ? "eager" : "lazy"}
                                                      priority={index === 0}
                                                      fetchPriority={index === 0 ? "high" : "low"}
                                                      decoding="async"
                                                      width={400}
                                                      height={300}
                                                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw" 
                                                    />
                                                    <div className="card-image-gradient-overlay"></div>
                                                  </div>
                                                ) : (
                                                  <AsciiArtPlaceholder className="card-ascii-placeholder" animate={true} height="140px" width="100%" />
                                                )} 
                                                <div className="card-image-overlay"></div> 
                                              </Link> 
                                              {isDraft && <div className="draft-overlay"><span className="draft-overlay-text">{/* ACCESS_PENDING */}</span><span className="draft-overlay-subtext">[ INTERNAL R&amp;D ]</span></div>} 
                                            </div> 
                                          </div>
                                          <div className="card-content-area">
                                               <h3 className={`card-title`}> {isDraft ? <span className="draft-title">{item.title}</span> : <Link prefetch={false} href={url} className="animated-underline relative" onClick={(e) => handleDecodeClick(e, url, isDraft)}>{item.title}</Link>} </h3>
                                               <p className={`card-excerpt ${isDraft ? 'draft-excerpt' : ''}`}>{item.excerpt || (isDraft ? "// Metadata Redacted..." : "// No Description Available...")}</p>
                                               {!isDraft && ( <div className="card-link-wrapper"> <Link prefetch={false} href={url} onClick={(e) => handleDecodeClick(e, url, isDraft)} className="decrypt-link group/link" aria-label={item.type === 'blog' ? `Read blog post: ${item.title}` : `View project: ${item.title}`}> {decryptingLink === url ? ( <span className="decrypting-text"><svg className="decrypt-spinner" aria-hidden="true"></svg>Decrypting...</span> ) : ( <> &gt; {item.type === 'blog' ? 'Read Entry' : 'View Project'} <ArrowRight size={12} className="card-arrow" aria-hidden="true"/> </> )} </Link> </div> )}
                                           </div>
                                     </div>
                                 </div>
                             );
                         })}
                     </div>
                     </>
                 )}
                 {/* Empty State */}
                 {(!displayItems || displayItems.length === 0) && mounted && ( <div className={`empty-state compact-area ${animationClass('delay-500')}`}><p>{/* NO FEATURED TRANSMISSIONS */}</p><p>[ Awaiting Signal Acquisition ]</p></div> )}
                {/* Blog & Research Link */}
                 <div className={`text-center mt-8 md:mt-10 ${animationClass('delay-700')}`}> <Link prefetch={false} href="/blog" className="rabbit-trail group"> <span className="rabbit-trail-text">Read Engineering Research &amp; Tutorials</span> <div className="rabbit-hole-animation"> <Rabbit size={18} className="rabbit-icon" aria-hidden="true"/> <div className="rabbit-hole-wrapper" aria-hidden="true"><div className="rabbit-hole-spiral"></div><div className="rabbit-hole-spiral spiral-2"></div><div className="rabbit-hole-spiral spiral-3"></div><div className="rabbit-hole-center"></div></div> </div> </Link> </div>
            </div> {/* End Container */}
           

            {/* --- Styles --- */}
            <style jsx>{`
                /* --- Base & Layout --- */
                 .hero-wrapper.themed { position: relative; overflow: hidden; padding-top: 2.5rem; padding-bottom: 3rem; background: var(--bg-gradient-dark), var(--bg-noise-standard); color: var(--text-primary); font-family: var(--font-body); min-height: auto; }
                 .hero-wrapper.hero-bottom-fade::after { content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 120px; background: linear-gradient(to bottom, transparent, var(--bg-primary) 90%); pointer-events: none; z-index: 15; }
                 .hero-bg-effects {
                    position: absolute; inset: 0; z-index: 0; pointer-events: none;
                    /* Promote to its own GPU layer so the SVG animation doesn't
                       trigger repaints of the rest of the hero on every frame. */
                    transform: translateZ(0);
                    will-change: transform;
                    contain: paint style;
                 }
                 .hero-bg-effects > :global(*) { opacity: 0.12; }
                 /* mix-blend-mode is removed: it forced full-stack repaints on
                    every animation tick (terminal decrypt, glitch, scanlines)
                    causing visible flashing on scroll and interaction. */
                 .noise-overlay { position: absolute; inset: 0; background: var(--bg-noise-soft); opacity: 0.18; z-index: 1; pointer-events: none; }
                 .mesh-gradient-overlay { position: absolute; inset: 0; z-index: -1; opacity: 0.25; pointer-events: none; }
                /* Ensure the hero content is always centered, even during initial load */
                .hero-wrapper,
                .hero-content-main,
                .mania-title,
                .hero-container {
                display: flex !important;
                flex-direction: column !important;
                align-items: center !important;
                justify-content: center !important;
                text-align: center !important;
                width: 100% !important;
                margin-left: auto !important;
                margin-right: auto !important;
                position: relative !important;
                }

                /* Prevent layout shift for title */
                .mania-title {
                margin-left: auto !important;
                margin-right: auto !important;
                text-align: center !important;
                }

                /* Style for the glitch text */
                .mania-glitch-text {
                position: relative !important;
                display: inline-block !important;
                text-align: center !important;
                margin: 0 auto !important;
                font-size: clamp(1.5rem, 4vw, 2.5rem) !important;
                font-weight: bold !important;
                color: var(--text-heading) !important;
                letter-spacing: 0.05em !important;
                }

                /* Styles for the terminal section to prevent layout shift */
                .terminal-contact-row {
                display: flex !important;
                flex-direction: column !important;
                align-items: center !important;
                justify-content: center !important;
                width: 100% !important;
                max-width: 100% !important;
                margin-left: auto !important;
                margin-right: auto !important;
                }

                /* Ensure skeleton loads with proper centering */
                .hero-skeleton {
                display: flex !important;
                flex-direction: column !important;
                align-items: center !important;
                justify-content: center !important;
                width: 100% !important;
                max-width: 100% !important;
                text-align: center !important;
                padding: 2rem 1rem !important;
                }
                 .hero-content-main.compact-top { margin-bottom: 1.4rem; margin-top: 0; text-align: center; padding: 0 1rem; max-width: 1120px; }
                 .hero-headline { font-family: var(--font-display); font-size: clamp(1.85rem, 4vw, 3.1rem); line-height: 1.15; font-weight: 800; color: var(--text-heading); max-width: 26ch; margin: 0 auto 0.9rem; letter-spacing: -0.02em; text-wrap: balance; }
                 .hero-lead { font-family: var(--font-body); font-size: clamp(1.125rem, 1.55vw, 1.25rem); line-height: 1.6; color: var(--text-primary); max-width: 68ch; margin: 0 auto 1.15rem; text-wrap: pretty; }
                 .hero-inline-link { color: var(--accent-primary); font-weight: 600; text-decoration: underline; text-underline-offset: 3px; border-bottom: none; }
                 .hero-inline-link:hover { color: var(--accent-highlight); }
                 .hero-proof-strip { list-style: none; padding: 0; margin: 0 auto 0.25rem; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0.55rem; max-width: 1080px; }
                 .hero-proof-chip { display: inline-flex; align-items: center; min-height: 38px; padding: 0.35rem 0.85rem; border-radius: 6px; border: 1px solid rgba(var(--accent-primary-rgb), 0.35); background: rgba(var(--bg-secondary-rgb), 0.82); color: var(--text-primary); font-family: var(--font-mono); font-size: 0.875rem; font-weight: 500; text-decoration: none; border-bottom: 1px solid rgba(var(--accent-primary-rgb), 0.35); transition: border-color 0.2s ease, background-color 0.2s ease, transform 0.2s ease; }
                 .hero-proof-chip:hover { border-color: var(--accent-highlight); color: var(--text-primary); background: rgba(var(--bg-tertiary-rgb), 0.92); transform: translateY(-1px); }
                 .hero-cta-group { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0.75rem; }
                 .secondary-hero-btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem; min-height: 44px; padding: 0.65rem 1.2rem; border-radius: 5px; border: 1.5px solid var(--accent-highlight); background: rgba(var(--bg-secondary-rgb), 0.85); color: var(--text-primary); font-family: var(--font-display); font-size: 0.9375rem; font-weight: 700; text-decoration: none; transition: border-color 0.2s ease, background-color 0.2s ease, transform 0.2s ease; }
                 .secondary-hero-btn:hover { background: rgba(var(--accent-highlight-rgb), 0.14); border-color: var(--accent-primary); color: var(--text-primary); transform: translateY(-1px); }
                 .tertiary-hero-link { display: inline-flex; align-items: center; min-height: 44px; padding: 0.4rem 0.65rem; font-family: var(--font-display); font-size: 0.9375rem; font-weight: 600; color: var(--text-primary); text-decoration: underline; text-underline-offset: 4px; border-bottom: none; }
                 .tertiary-hero-link:hover { color: var(--accent-highlight); }

                /* --- Minimal Quote Styling --- */
                 .quote-wrapper { display: block; margin-bottom: 1.5rem; cursor: pointer; background: none; border: none; padding: 0; user-select: none; max-width: 65ch; margin-left: auto; margin-right: auto; min-height: 1.6em; position: relative; text-align: center; }
                 .quote-text { font-family: var(--font-mono); font-size: clamp(0.8rem, 1.6vw, 0.9rem); line-height: 1.6; color: var(--text-secondary); opacity: 1; transition: opacity 0.3s ease, color 0.3s ease, text-shadow 0.3s ease; position: relative; display: inline-block; padding: 0.1rem 0.3rem; text-shadow: 0 0 3px rgba(var(--bg-primary-rgb), 0.5); }
                 .quote-wrapper:hover .quote-text:not(.quote-glitch-active) { opacity: 0.9; color: var(--accent-highlight); text-shadow: 0 0 8px rgba(var(--accent-highlight-rgb), 0.3); animation-play-state: paused; }
                 @keyframes subtle-flicker { 0%, 100% { opacity: 0.6; filter: brightness(0.9); } 30% { opacity: 0.65; filter: brightness(1); } 70% { opacity: 0.55; filter: brightness(0.95); } }
                 /* Glitch Effect */
                  .quote-glitch-active { animation: ethereal-glitch-v2 ${QUOTE_GLITCH_DURATION_MS}ms ease-in-out forwards; color: transparent !important; text-shadow: none !important; opacity: 1 !important; }
                  .quote-glitch-active::before, .quote-glitch-active::after { content: attr(data-text); position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: none; overflow: hidden; clip-path: none; opacity: 0.9; }
                  .quote-glitch-active::before { color: var(--accent-secondary); text-shadow: -0.5px 0 rgba(var(--accent-primary-rgb), 0.7); animation: glitch-layer-1 ${QUOTE_GLITCH_DURATION_MS / 2}ms infinite linear alternate-reverse; }
                  .quote-glitch-active::after { color: var(--accent-primary); text-shadow: 0.5px 0 rgba(var(--accent-alert-rgb), 0.6); animation: glitch-layer-2 ${QUOTE_GLITCH_DURATION_MS / 3}ms infinite linear alternate-reverse; }
                  @keyframes glitch-layer-1 { 0%, 100% { transform: translate(0, 0); opacity: 0.8; } 50% { transform: translate(1.5px, -0.5px); opacity: 0.5; } }
                  @keyframes glitch-layer-2 { 0%, 100% { transform: translate(0, 0); opacity: 0.7; } 33% { transform: translate(-0.5px, 0.5px); opacity: 0.9; } 66% { transform: translate(0.5px, 1px); opacity: 0.6; } }
                  @keyframes ethereal-glitch-v2 { 0% { opacity: 0.1; } 10%, 90% { opacity: 1; } 100% { opacity: 0.8; } }

                 /* --- V6 Refined Main Heading Styling --- */
                  .hero-heading-container { margin-bottom: 1.5rem; perspective: 1000px; }
                  .hero-main-heading { font-size: clamp(2.4rem, 7vw, 4.5rem); color: var(--text-heading); font-weight: 800; position: relative; display: inline-block; font-family: var(--font-display); letter-spacing: -0.035em; line-height: 1.05; }
                  .heading-perspective-wrapper { display: inline-block; transition: transform 0.4s ease-out; transform-style: preserve-3d; }
                  .hero-heading-container:hover .heading-perspective-wrapper { transform: translateZ(12px) rotateX(-3.5deg); }
                  .main-heading-popout { display: inline-block; transform-style: preserve-3d; transform: translateZ(28px) rotateX(-9deg) rotateY(1.2deg); text-shadow: 1px 1px 0px rgba(0,0,0, 0.18), 2px 2px 0px rgba(0,0,0, 0.16), 3px 3px 0px rgba(0,0,0, 0.14), 4px 4px 0px rgba(0,0,0, 0.12), 5px 5px 0px rgba(0,0,0, 0.10), 0 0 20px rgba(var(--accent-highlight-rgb), 0.3), 0 0 35px rgba(var(--accent-highlight-rgb), 0.2); transition: text-shadow 0.4s ease-out, transform 0.4s ease-out; animation: heading-float 12s infinite alternate ease-in-out; }
                  .hero-heading-container:hover .main-heading-popout { transform: translateZ(32px) rotateX(-10deg) rotateY(1.5deg); text-shadow: 1px 1px 0px rgba(0,0,0, 0.22), 2px 2px 0px rgba(0,0,0, 0.20), 3px 3px 0px rgba(0,0,0, 0.18), 4px 4px 0px rgba(0,0,0, 0.16), 5px 5px 0px rgba(0,0,0, 0.14), 6px 6px 0px rgba(0,0,0, 0.12), 7px 7px 0px rgba(0,0,0, 0.10), 0 0 25px rgba(var(--accent-highlight-rgb), 0.4), 0 0 40px rgba(var(--accent-highlight-rgb), 0.3); }
                  .main-heading-glitch::before, .main-heading-glitch::after { opacity: 0.5; content: attr(data-text); position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: var(--bg-primary); overflow: hidden; color: var(--accent-muted1); }
                  .main-heading-glitch::before { left: 1px; animation: glitch-anim-subtle-1 4s infinite linear alternate steps(2, end); }
                  .main-heading-glitch::after { left: -1px; color: var(--accent-muted2); animation: glitch-anim-subtle-2 4.5s infinite linear alternate-reverse steps(3, start); }
                  @keyframes glitch-anim-subtle-1 { 0% { clip-path: rect(10px, 9999px, 30px, 0); } 100% { clip-path: rect(70px, 9999px, 90px, 0); } }
                  @keyframes glitch-anim-subtle-2 { 0% { clip-path: rect(50px, 9999px, 75px, 0); } 100% { clip-path: rect(20px, 9999px, 45px, 0); } }
                  @keyframes heading-float { from { transform: translateZ(27px) rotateX(-8.5deg) rotateY(1deg); } to { transform: translateZ(31px) rotateX(-9.5deg) rotateY(1.5deg); } }

                 /* --- Terminal & Contact (V6 Styles) --- */
                  .terminal-contact-row.compact-row { margin-bottom: 1.5rem; gap: 0.8rem; display: flex; flex-direction: column; align-items: center;}
                  @media (min-width: 768px) { .terminal-contact-row.compact-row { flex-direction: row; justify-content: center; gap: 1rem; align-items: center; } }
                  .terminal-container { max-width: 300px; background: rgba(var(--bg-terminal, var(--bg-secondary-rgb)), 0.97); border: 1px solid rgba(var(--accent-terminal-border, var(--accent-secondary-rgb)), 0.4); box-shadow: 0 1px 6px rgba(var(--shadow-color), 0.18), inset 0 0 6px rgba(var(--accent-terminal-glow, var(--accent-secondary-rgb)), 0.1); padding: 0.3rem 0.4rem 0.4rem 0.4rem; border-radius: var(--radius-sm); backdrop-filter: blur(6px); position: relative; width: 100%; margin: 0 auto; transition: box-shadow 0.3s ease; }
                  @media (min-width: 768px) { .terminal-container { width: 400px; max-width: 400px; margin: 0; flex-shrink: 0; } }
                  .terminal-header { display: flex; align-items: center; height: 1.1rem; margin-bottom: 0.3rem; padding: 0 0.15rem; }
                  .terminal-buttons { display: flex; gap: 0.35rem; } .terminal-button { width: 0.55rem; height: 0.55rem; border-radius: 50%; opacity: 0.9; } .terminal-button.red { background-color: #ff5f57; } .terminal-button.yellow { background-color: #febc2e; } .terminal-button.green { background-color: #28c840; }
                  .terminal-label { font-family: var(--font-mono); font-size: 0.875rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.08em; margin-left: auto; opacity: 0.85; padding-right: 0.2rem; }
                  .ellipsis-anim::after { content: '.'; animation: ellipsis-anim 1.5s infinite steps(3, end); display: inline-block; vertical-align: bottom; overflow: hidden; width: 1.2em; }
                  @keyframes ellipsis-anim { 0% { width: 0.3em; } 33% { width: 0.6em; } 66%, 100% { width: 0.9em; } }
                  .terminal-text-area { display: flex; align-items: baseline; font-family: var(--font-mono); font-size: 0.875rem; line-height: 1.45; color: var(--accent-terminal-text, var(--accent-primary)); padding: 0.3rem 0.45rem 0.2rem 0.45rem; min-height: 2rem; width: 100%; overflow: hidden; background: rgba(var(--bg-primary-rgb), 0.3); border-radius: 2px; border: 1px solid rgba(var(--accent-terminal-border, var(--accent-secondary-rgb)), 0.2); }
                  .terminal-prompt { color: var(--accent-terminal-prompt, var(--accent-secondary)); margin-right: 0.3rem; flex-shrink: 0; }
                  .terminal-text { flex-grow: 1; flex-shrink: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: left; position: relative; vertical-align: baseline; }
                  /* Slowed from 0.08s to 0.4s and applied to text only (was triggering
                     a layout-paint loop 12x/sec that visibly flashed adjacent elements). */
                  .terminal-text.decrypting { animation: terminal-decrypt 0.4s steps(2) infinite; }
                  .terminal-cursor { margin-left: 0.1rem; font-weight: bold; color: var(--accent-terminal-cursor, var(--accent-highlight)); vertical-align: baseline; flex-shrink: 0; animation: cursor-blink 1.06s infinite steps(2); }
                  /* CSS-only cursor blink - no JS state updates needed */
                  .terminal-scanline { position: absolute; top: 0; left: 0; right: 0; bottom: 0; pointer-events: none; background: linear-gradient(to bottom, transparent 50%, rgba(var(--accent-terminal-glow, var(--accent-secondary-rgb)), 0.06) 51%, transparent 52%); background-size: 100% 2.5px; opacity: 0.4; animation: scan-anim 7s linear infinite; z-index: -1; }
                  @keyframes scan-anim { from { background-position: 0 0; } to { background-position: 0 70px; } }
                  @keyframes cursor-blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
                  @keyframes terminal-decrypt { 0% { filter: brightness(1.2) contrast(1.1); } 50% { filter: brightness(0.9) contrast(0.9) } 100% { filter: none; } }
                  .contact-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; font-family: var(--font-display); font-size: 0.9375rem; font-weight: 700; letter-spacing: 0.02em; padding: 0.65rem 1.35rem; border-radius: 5px; border: 1.5px solid var(--accent-primary); color: var(--bg-primary); background: var(--accent-primary); box-shadow: 2px 2px 0px rgba(var(--accent-primary-rgb), 0.45); transition: all 0.2s ease-out; text-decoration: none; position: relative; overflow: hidden; margin-top: 0; }
                  :global(html.dark) .contact-btn, :global(html.dark) .contact-btn .contact-btn-content { color: var(--bg-primary) !important; }
                  @media (min-width: 768px) { .contact-btn { margin-top: 0; } }
                  .contact-btn-content { display: inline-flex; align-items: center; gap: 0.5rem; position: relative; z-index: 2; }
                  .contact-btn-icon { width: 1rem; height: 1rem; transition: transform 0.2s ease; }
                  .contact-btn:hover .contact-btn-icon { transform: translateX(2px) translateY(-2px); }
                  .contact-btn:hover { border-color: var(--accent-highlight); color: var(--bg-primary); transform: translate(-1px, -1px); box-shadow: 3px 3px 0px rgba(var(--accent-primary-rgb), 0.8), 0 0 20px rgba(var(--accent-highlight-rgb), 0.35); filter: brightness(1.06); }
                  :global(html.dark) .contact-btn:hover, :global(html.dark) .contact-btn:hover .contact-btn-content { color: var(--bg-primary) !important; }
                  .contact-btn-glow { position: absolute; inset: -2px; z-index: 1; background: radial-gradient(circle, rgba(var(--accent-highlight-rgb), 0.5) 0%, transparent 70%); filter: blur(10px); opacity: 0; transition: opacity 0.3s ease; }
                  .contact-btn:hover .contact-btn-glow { opacity: 0.6; }

                 /* --- Latest items: one column on phones, two from 640 px, three from 1024 px,
                    upright, inside a 1280 px column so wide screens do not stretch them. --- */
                 .featured-items-area.compact-area {
                   margin: 1.5rem auto 0;
                   gap: 1.25rem;
                   display: grid;
                   grid-template-columns: minmax(0, 1fr);
                   position: relative;
                   width: 100%;
                   max-width: 1280px;
                   padding: 0 1rem;
                   box-sizing: border-box;
                 }
                 @media (min-width: 640px) { .featured-items-area.compact-area { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
                 @media (min-width: 1024px) { .featured-items-area.compact-area { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
                 .featured-item-wrapper { position: relative; width: 100%; }
                 .item-4, .item-5, .item-6 { display: none; }

                 .holographic-card {
                   min-height: 250px;
                   /* Solid semi-transparent fill replaces backdrop-filter — the
                      blur was forcing a recomposite of the layer behind every
                      card on every parent re-render (terminal text cycle, scroll,
                      hover) which was a primary cause of hero flashing. */
                   background: rgba(var(--bg-tertiary-rgb), 0.55);
                   border: 1px solid rgba(var(--accent-primary-rgb), 0.12);
                   border-radius: 8px 3px 10px 4px;
                   padding: 0;
                   overflow: hidden;
                   transition: transform 0.3s ease, box-shadow 0.3s ease;
                   box-shadow: 0 3px 10px rgba(var(--shadow-color), 0.12), inset 0 0 4px rgba(var(--bg-primary-rgb), 0.15);
                   z-index: 1;
                   height: 100%;
                   display: flex;
                   flex-direction: column;
                   position: relative;
                   width: 100%;
                   /* Isolate paint so card animations don't repaint hero background */
                   contain: layout paint;
                 }
                 
                 /* Responsive card sizing */
                 @media (max-width: 768px) {
                   .holographic-card {
                     min-height: 220px;
                   }
                 }
                 
                 @media (max-width: 640px) {
                   .holographic-card {
                     min-height: 200px;
                     border-radius: 6px 2px 8px 3px;
                   }
                 }
                 
                 @media (max-width: 480px) {
                   .holographic-card {
                     min-height: 180px;
                     border-radius: 4px 2px 6px 2px;
                   }
                 }
                 .featured-item-wrapper > .holographic-card { height: 100%; }
                 .holographic-card:hover { box-shadow: 0 10px 25px rgba(var(--shadow-color), 0.25), inset 0 0 8px rgba(var(--bg-primary-rgb), 0.1), 0 0 15px rgba(var(--accent-highlight-rgb), 0.1); transform: var(--card-transform, translateY(-3px)) scale(1.015); }
                 .card-header { padding: 0.3rem 0.5rem; display: flex; align-items: center; gap: 0.35rem; border-bottom: 1px solid rgba(var(--text-primary-rgb), 0.05); background: rgba(var(--bg-secondary-rgb), 0.25); }
                 .card-header .icon { width: 14px; height: 14px; flex-shrink: 0; } 
                 .card-type-label { font-family: var(--font-mono); font-size: 0.875rem; text-transform: uppercase; letter-spacing: 0.04em; opacity: 0.9; } 
                 .card-category-badge { padding: 0.12rem 0.45rem; font-size: 0.875rem; font-weight: 600; border-radius: 3px; text-transform: capitalize; margin-left: auto; }
                 
                 .card-is-blog .card-header .icon { color: var(--accent-secondary); } .card-is-blog .card-category-badge { background-color: rgba(var(--accent-secondary-rgb), 0.2); color: var(--accent-secondary); border: 1px solid rgba(var(--accent-secondary-rgb), 0.3); }
                 .card-is-blog .card-image-container { border-color: rgba(var(--accent-secondary-rgb), 0.2); }
                 .card-is-project .card-header .icon { color: var(--accent-primary); } .card-is-project .card-category-badge { background-color: rgba(var(--accent-primary-rgb), 0.2); color: var(--accent-primary); border: 1px solid rgba(var(--accent-primary-rgb), 0.3); }
                 .card-is-project .card-image-container { border-color: rgba(var(--accent-primary-rgb), 0.2); }
                 .card-image-container { position: relative; aspect-ratio: 4 / 3; overflow: hidden; border-radius: 6px 2px 8px 3px; border: 1px solid rgba(var(--accent-primary-rgb), 0.15); }
                 .image-link-wrapper { position: relative; display: block; width: 100%; height: 100%; }
                 .card-image-link { position: relative; display: block; width: 100%; height: 100%; border-radius: inherit; overflow: hidden; }
                 .card-image-link.draft-disabled { cursor: default; }
                 .card-image-wrapper { position: relative; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; overflow: hidden; border-radius: inherit; background: var(--bg-secondary); }
                 .card-image { width: 100%; height: 100%; object-fit: cover; object-position: center; transition: transform 0.4s ease, filter 0.4s ease; filter: saturate(0.9); border-radius: inherit; }
                 .card-image-gradient-overlay { position: absolute; inset: 0; background: linear-gradient(135deg, rgba(var(--accent-primary-rgb), 0.15) 0%, transparent 30%, rgba(var(--accent-highlight-rgb), 0.08) 70%, transparent 100%), linear-gradient(to top, rgba(var(--bg-primary-rgb), 0.4) 0%, transparent 50%); pointer-events: none; border-radius: inherit; z-index: 1; }
                 .group:hover .holographic-card:not(.is-draft) .card-image { transform: scale(1.05); filter: saturate(1.1); }
                 .group:hover .holographic-card:not(.is-draft) .card-image-gradient-overlay { background: linear-gradient(135deg, rgba(var(--accent-primary-rgb), 0.2) 0%, transparent 25%, rgba(var(--accent-highlight-rgb), 0.12) 75%, transparent 100%), linear-gradient(to top, rgba(var(--bg-primary-rgb), 0.3) 0%, transparent 60%); }
                 .card-ascii-placeholder { padding: 0.5rem; height: 100%; width: 100%; display: flex; align-items: center; justify-content: center; background: var(--bg-secondary); color: var(--accent-primary); opacity: 0.6; font-size: 0.6rem; line-height: 1; }
                 .card-image-overlay { position: absolute; inset: 0; background: linear-gradient(to top, rgba(var(--bg-primary-rgb), 0.7) 0%, rgba(var(--bg-primary-rgb), 0.2) 30%, transparent 60%), linear-gradient(135deg, rgba(var(--accent-primary-rgb), 0.1) 0%, transparent 40%); pointer-events: none; border-radius: inherit; }
                 .card-image-container::after { content: ''; position: absolute; inset: 0; background: linear-gradient(45deg, transparent 40%, rgba(var(--accent-highlight-rgb), 0.05) 50%, transparent 60%); pointer-events: none; opacity: 0; transition: opacity 0.3s ease; border-radius: inherit; }
                 .group:hover .card-image-container::after { opacity: 1; }
                 .draft-overlay { position: absolute; inset: 0; z-index: 5; display: flex; flex-direction: column; align-items: center; justify-content: center; background: rgba(var(--bg-primary-rgb), 0.88); backdrop-filter: blur(1.5px); color: var(--accent-alert); text-align: center; font-family: var(--font-mono); opacity: 0; animation: fade-in-draft-overlay 0.4s ease forwards; border-top: 1px dashed rgba(var(--accent-alert-rgb), 0.4); }
                 @keyframes fade-in-draft-overlay { from { opacity: 0; } to { opacity: 1; } }
                 .draft-overlay-text { font-size: 0.875rem; font-weight: bold; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 0.2rem; text-shadow: 0 0 4px var(--accent-alert); }
                 .draft-overlay-subtext { font-size: 0.875rem; opacity: 0.85; letter-spacing: 0.04em; }
                 .card-content-area { padding: 0.65rem 0.8rem 0.8rem 0.8rem; flex-grow: 1; display: flex; flex-direction: column; }
                 .card-title { font-size: 1.08rem; line-height: 1.32; margin-bottom: 0.4rem; font-weight: 700; color: var(--text-heading); }
                 .card-title a { color: inherit; text-decoration: none; border-bottom: none; }
                 .draft-title { color: var(--text-muted); }
                 .card-excerpt { font-size: 0.9375rem; line-height: 1.55; margin-bottom: 0.65rem; color: var(--text-primary); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
                 
                 .draft-excerpt { filter: blur(1.2px); opacity: 0.65; mask-image: none; -webkit-mask-image: none; color: var(--text-muted); }
                 .card-link-wrapper { padding-top: 0.4rem; border-top: 1px solid rgba(var(--accent-primary-rgb), 0.14); text-align: right; margin-top: auto; }
                 .decrypt-link { display: inline-flex; align-items: center; gap: 0.3rem; font-family: var(--font-mono); font-size: 0.875rem; color: var(--accent-primary); transition: color 0.2s ease, letter-spacing 0.2s ease; text-transform: uppercase; letter-spacing: 0.04em; cursor: pointer; border-bottom: none; }
                 .group\/link:hover .decrypt-link { color: var(--accent-highlight); letter-spacing: 0.07em; }
                 .decrypting-text { display: inline-flex; align-items: center; color: var(--accent-highlight); font-style: italic; }
                 .decrypt-spinner { width: 0.9rem; height: 0.9rem; margin-right: 0.4rem; animation: spin 1s linear infinite; }
                 @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                 .card-arrow { width: 12px; height: 12px; margin-left: 0.25rem; transition: transform 0.2s ease; }
                 .group\/link:hover .card-arrow { transform: translateX(3px); }

                 /* --- Enter Archives Button --- */
                 .rabbit-trail { 
                     display: inline-flex; align-items: center; justify-content: center; 
                     padding: 0.7rem 1.5rem; font-family: var(--font-display); font-size: 0.9rem; font-weight: 600; 
                     color: var(--text-primary); background: var(--bg-secondary); 
                     border: 1px solid rgba(var(--accent-secondary-rgb), 0.4); border-radius: 5px; 
                     box-shadow: var(--shadow-medium); text-decoration: none; position: relative; overflow: hidden; 
                     transition: all 0.3s ease; letter-spacing: 0.03em; 
                 }
                 
                 /* Light mode specific styling for rabbit trail */
                 :root .rabbit-trail {
                     color: var(--color-light-ink); /* Dark text for light mode */
                     background: var(--color-light-paper);
                     border-color: rgba(var(--color-light-burgundy), 0.4);
                 }
                 
                 /* Dark mode specific styling for rabbit trail */
                 html.dark .rabbit-trail {
                     color: var(--text-primary); /* Light text for dark mode */
                     background: var(--bg-secondary);
                     border-color: rgba(var(--accent-secondary-rgb), 0.4);
                 }
                 
                 .rabbit-trail:hover { 
                     background: var(--bg-tertiary); border-color: var(--accent-secondary); 
                     color: var(--accent-secondary); box-shadow: var(--shadow-lifted), 0 0 15px rgba(var(--accent-secondary-rgb), 0.2); 
                     transform: translateY(-2px); 
                 }
                 
                 /* Light mode hover styling */
                 :root .rabbit-trail:hover {
                     background: var(--color-light-cream);
                     border-color: var(--color-light-burgundy);
                     color: var(--color-light-burgundy);
                 }
                 
                 /* Dark mode hover styling */
                 html.dark .rabbit-trail:hover {
                     background: var(--bg-tertiary);
                     border-color: var(--accent-secondary);
                     color: var(--accent-secondary);
                 }
                 
                 /* --- Rabbit Hole Animation (Enhanced CSS-only) --- */
                 .rabbit-hole-animation {
                     display: inline-flex;
                     align-items: center;
                     gap: 0.6rem;
                     margin-left: 0.5rem;
                     position: relative;
                 }
                 
                 .rabbit-icon {
                     color: var(--accent-secondary);
                     transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
                     will-change: transform;
                 }
                 
                 .rabbit-trail:hover .rabbit-icon {
                     transform: translateY(8px) rotate(10deg);
                     color: var(--accent-highlight);
                 }
                 
                 .rabbit-hole-wrapper {
                     position: relative;
                     width: 36px;
                     height: 36px;
                     display: flex;
                     align-items: center;
                     justify-content: center;
                 }
                 
                 .rabbit-hole-spiral {
                     position: absolute;
                     border: 2px solid var(--accent-secondary);
                     border-radius: 50%;
                     opacity: 0.3;
                     animation: spiralSpin 10s linear infinite;
                     will-change: transform, opacity;
                 }
                 
                 .rabbit-hole-spiral {
                     width: 30px;
                     height: 30px;
                     border-style: dashed;
                 }
                 
                 .spiral-2 {
                     width: 22px;
                     height: 22px;
                     opacity: 0.4;
                     animation-duration: 8s;
                     animation-direction: reverse;
                     border-color: var(--accent-highlight);
                 }
                 
                 .spiral-3 {
                     width: 14px;
                     height: 14px;
                     opacity: 0.5;
                     animation-duration: 6s;
                     border-color: var(--accent-primary);
                 }
                 
                 .rabbit-hole-center {
                     width: 6px;
                     height: 6px;
                     background: var(--accent-secondary);
                     border-radius: 50%;
                     position: relative;
                     z-index: 2;
                     box-shadow: 0 0 8px rgba(var(--accent-secondary-rgb), 0.6);
                     animation: pulse 2s ease-in-out infinite;
                 }
                 
                 .rabbit-trail:hover .rabbit-hole-spiral {
                     opacity: 0.7;
                     border-color: var(--accent-highlight);
                     animation-duration: 3s;
                 }
                 
                 .rabbit-trail:hover .rabbit-hole-center {
                     background: var(--accent-highlight);
                     box-shadow: 0 0 12px rgba(var(--accent-highlight-rgb), 0.8);
                 }
                 
                 @keyframes spiralSpin {
                     from { transform: rotate(0deg) scale(1); }
                     to { transform: rotate(360deg) scale(0.95); }
                 }
                 
                 @keyframes pulse {
                     0%, 100% { transform: scale(1); opacity: 1; }
                     50% { transform: scale(1.2); opacity: 0.8; }
                 }

                 /* --- Animation & Utility --- */
                 @keyframes fadeInUp { from { opacity: 0; transform: translateY(12px); filter: blur(2px); } to { opacity: 1; transform: translateY(0); filter: blur(0); } }
                 .fade-in-up { animation: fadeInUp 0.45s ease-out both; }
                 .delay-100 { animation-delay: 0.1s; } .delay-200 { animation-delay: 0.18s; } .delay-300 { animation-delay: 0.26s; } .delay-350 { animation-delay: 0.30s; } .delay-500 { animation-delay: 0.4s; } .delay-700 { animation-delay: 0.5s; }
                 .animated-underline::after { content: ''; position: absolute; width: 0; height: 1.5px; display: block; margin-top: 2px; right: 0; background: var(--accent-highlight); transition: width .3s ease; }
                 .animated-underline:hover::after { width: 100%; left: 0; background: var(--accent-highlight); }
                 .empty-state { text-align: center; padding: 1.5rem; color: var(--text-muted); font-family: var(--font-mono); font-size: 0.8rem; border: 1px dashed var(--bg-tertiary); border-radius: var(--radius-base); background: rgba(var(--bg-secondary-rgb), 0.2); margin-top: 1.5rem; /* Compressed */ }

            `}</style>
        </div>
    );
}