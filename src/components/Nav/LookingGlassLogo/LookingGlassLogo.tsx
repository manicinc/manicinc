// src/components/LookingGlassLogo/LookingGlassLogo.tsx
import React from 'react';
// Link is now handled by the parent NavLogo component
import styles from './LookingGlassLogo.module.css'; // Import the CSS module

interface LookingGlassLogoProps {
    scale?: number; // Add scale prop for sizing
    crestOnly?: boolean; // Render compact antique mirror crest without inline SVG wordmark
}

const LookingGlassLogo: React.FC<LookingGlassLogoProps> = ({ scale = 1, crestOnly = false }) => {
    // Unique IDs for SVG elements - always call useId unconditionally
    const reactId = React.useId();
    const uniqueSuffix = reactId ? reactId.replace(/:/g, '') : Math.random().toString(36).substring(2, 9);
    const gradientId = `lg-grad-${uniqueSuffix}`;
    const warpFilterId = `lg-warp-${uniqueSuffix}`; // Original warp filter
    const maskId = `lg-mask-${uniqueSuffix}`;
    const patternId = `lg-pattern-${uniqueSuffix}`;
    const glowFilterId = `lg-glow-${uniqueSuffix}`;
    const textGlitchFilterId = `lg-text-glitch-${uniqueSuffix}`; // New filter for text glitch

    // Apply scaling to the wrapper and SVG
    const wrapperStyle = !crestOnly && scale !== 1
        ? { transform: `scale(${scale})`, transformOrigin: 'left top' }
        : undefined;

    return (
        // The Link component is now wrapping this in NavLogo.tsx
        // Apply wrapper class for styling (e.g., underline removal)
        <div
            className={`${styles.lookingGlassWrapper} ${crestOnly ? styles.lookingGlassCrestWrapper : ''} group`}
            style={wrapperStyle}
        >
            <svg
                viewBox={crestOnly ? '-14 -24 128 148' : '-20 -30 260 180'}
                className={crestOnly ? styles.lookingGlassCrestSvg : styles.lookingGlassSvg}
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                style={{ color: 'var(--lg-logo-color, var(--accent-highlight))' } as React.CSSProperties}
            >
                <title>The Looking Glass</title>
                <defs>
                    {/* Glow Filter */}
                    <filter id={glowFilterId} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="coloredBlur"/><feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
                    {/* Mirror Surface Gradient */}
                    {crestOnly ? (
                        <radialGradient id={gradientId} cx="42%" cy="34%" r="72%" fx="34%" fy="28%">
                            <stop offset="0%" stopColor="var(--lg-mirror-core, #33274c)" stopOpacity="0.96" />
                            <stop offset="48%" stopColor="var(--lg-mirror-mid, #1b122c)" stopOpacity="0.98" />
                            <stop offset="100%" stopColor="var(--lg-mirror-edge, #0c0716)" stopOpacity="1" />
                        </radialGradient>
                    ) : (
                        <radialGradient id={gradientId} cx="50%" cy="50%" r="65%" fx="40%" fy="45%"><stop offset="0%" stopColor="rgba(var(--bg-tertiary-rgb, 255, 255, 255), 0.5)" stopOpacity="0.7" /><stop offset="40%" stopColor="rgba(var(--bg-secondary-rgb, 240, 240, 240), 0.6)" stopOpacity="0.8" /><stop offset="85%" stopColor="rgba(var(--bg-primary-rgb, 230, 230, 230), 0.7)" stopOpacity="0.9" /><stop offset="100%" stopColor="rgba(var(--shadow-color-rgb, 0, 0, 0), 0.15)" stopOpacity="1" /></radialGradient>
                    )}
                    {/* Mirror Surface Warp Filter */}
                    <filter id={warpFilterId} x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.03 0.06" numOctaves="2" seed="10" result="warp"/><feGaussianBlur in="warp" stdDeviation="0.7" result="blurWarp" /><feDisplacementMap in="SourceGraphic" in2="blurWarp" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="displaced"/><feSpecularLighting surfaceScale="2" specularConstant=".6" specularExponent="12" lightingColor="rgba(255, 255, 240, 0.8)" in="blurWarp" result="specular"><feDistantLight azimuth="230" elevation="50" /></feSpecularLighting><feComposite in="SourceGraphic" in2="specular" operator="arithmetic" k1="0" k2="0.6" k3="0.6" k4="0" result="lit"/><feComposite in="lit" in2="displaced" operator="in"/></filter>
                    {/* Mask for Mirror Content */}
                    <mask id={maskId}><ellipse cx="50" cy="50" rx="37" ry="43" fill="white" /></mask>
                    {/* Pattern for Background */}
                    <pattern id={patternId} patternUnits="userSpaceOnUse" width="10" height="10" patternTransform="rotate(45)"><path d="M 0 0 L 10 0 L 10 1 L 0 1 Z" fill="rgba(var(--lg-logo-color-rgb, var(--accent-highlight-rgb)), 0.04)" /><path d="M 0 5 L 10 5 L 10 6 L 0 6 Z" fill="rgba(var(--lg-logo-color-rgb, var(--accent-highlight-rgb)), 0.04)" /></pattern>

                    {/* Filter for Text Glitch on Hover */}
                    <filter id={textGlitchFilterId} x="-10%" y="-10%" width="120%" height="120%">
                        <feTurbulence baseFrequency="0.8" numOctaves="1" result="turbulence" />
                        <feDisplacementMap in="SourceGraphic" in2="turbulence" scale="1.5" />
                        <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.9 0" result="transparency"/>
                        <feComponentTransfer in="transparency" result="adjustedColor">
                            <feFuncR type="linear" slope="0.9"/>
                            <feFuncG type="linear" slope="1.1"/>
                            <feFuncB type="linear" slope="1.0"/>
                        </feComponentTransfer>
                        <feMerge>
                            <feMergeNode in="adjustedColor"/>
                        </feMerge>
                    </filter>
                </defs>

                {/* Apply group class for CSS hover targeting */}
                <g className={styles.logoGroup}>
                    {/* Mirror Group */}
                    <g transform="translate(0, 0)">
                        {/* Mirror background pattern */}
                        <path d="M50,2 A48,48 0 0 1 98,50 A48,48 0 0 1 50,98 A48,48 0 0 1 2,50 A48,48 0 0 1 50,2 Z" fill={`url(#${patternId})`} opacity="0.6" className={styles.patternBg}/>
                        {/* Mirror surface ellipse */}
                        <ellipse
                            cx="50"
                            cy="50"
                            rx="37"
                            ry="43"
                            fill={`url(#${gradientId})`}
                            filter={crestOnly ? undefined : `url(#${warpFilterId})`}
                            className={styles.mirrorSurface}
                        />
                        {crestOnly && (
                            <g mask={`url(#${maskId})`} className={styles.mirrorGlint}>
                                <path d="M18,22 L42,6 L54,14 L24,42 Z" fill="var(--lg-mirror-sheen, rgba(245, 224, 174, 0.16))" />
                                <path d="M35,28 L37.2,34.8 L44,37 L37.2,39.2 L35,46 L32.8,39.2 L26,37 L32.8,34.8 Z" fill="var(--lg-mirror-star, #f6e1ad)" opacity="0.92" />
                                <circle cx="65" cy="64" r="1.8" fill="var(--lg-mirror-star, #f6e1ad)" opacity="0.55" />
                            </g>
                        )}
                        {/* Frame group */}
                        <g className={styles.frameGroup} stroke="currentColor" strokeWidth="1" fill="none" strokeLinecap="round" strokeLinejoin="round">
                            {/* Frame paths and ornaments */}
                            <path d="M50,4 A46,46 0 0 1 96,50 A46,46 0 0 1 50,96 A46,46 0 0 1 4,50 A46,46 0 0 1 50,4 Z" strokeWidth={crestOnly ? '3.8' : '3.5'} opacity="0.96" className={styles.frameMain}/>
                            <path d="M50,8 A42,42 0 0 1 92,50 A42,42 0 0 1 50,92 A42,42 0 0 1 8,50 A42,42 0 0 1 50,8 Z" strokeWidth={crestOnly ? '1.1' : '0.8'} opacity="0.78" strokeDasharray="3 2" className={styles.frameDetail}/>
                            <g className={styles.frameScrollwork}><path d="M35,15 C40,5 60,5 65,15" /> <path d="M40,18 C45,10 55,10 60,18" strokeWidth="0.6"/><path d="M35,85 C40,95 60,95 65,85" /> <path d="M40,82 C45,90 55,90 60,82" strokeWidth="0.6"/><path d="M15,35 C5,40 5,60 15,65" /> <path d="M18,40 C10,45 10,55 18,60" strokeWidth="0.6"/><path d="M85,35 C95,40 95,60 85,65" /> <path d="M82,40 C90,45 90,55 82,60" strokeWidth="0.6"/></g>
                            <g className={`${styles.ornament} ${styles.topOrnament}`} transform="translate(50 4) scale(0.8)"> <path d="M0,0 Q10,-12 20,0 M-20,0 Q-10,-12 0,0 M0,0 Q5,-5 8,-8 C 12,-12 15,-12 15,-8 Q 15, -5 10,0" /><path d="M0,0 Q-5,-5 -8,-8 C -12,-12 -15,-12 -15,-8 Q -15, -5 -10,0" /><path d="M-7,-15 C-7,-20 0,-22 0,-22 C0,-22 7,-20 7,-15 C 7,-10 0,-10 0,-10 C 0,-10 -7,-10 -7,-15 Z" strokeWidth="1.2"/><circle cx="0" cy="-25" r="2.6" fill="currentColor" stroke="none" className={styles.ornamentJewel}/></g>
                            <g className={`${styles.ornament} ${styles.bottomOrnament}`} transform="translate(50 96) scale(0.8 -0.8)"><path d="M0,0 Q10,-12 20,0 M-20,0 Q-10,-12 0,0 M0,0 Q5,-5 8,-8 C 12,-12 15,-12 15,-8 Q 15, -5 10,0" /><path d="M0,0 Q-5,-5 -8,-8 C -12,-12 -15,-12 -15,-8 Q -15, -5 -10,0" /><path d="M-7,-15 C-7,-20 0,-22 0,-22 C0,-22 7,-20 7,-15 C 7,-10 0,-10 0,-10 C 0,-10 -7,-10 -7,-15 Z" strokeWidth="1.2"/><circle cx="0" cy="-25" r="2.6" fill="currentColor" stroke="none" className={styles.ornamentJewel}/></g>
                            <g className={`${styles.ornament} ${styles.leftOrnament}`} transform="translate(4 50) scale(0.7) rotate(-90)"><path d="M0,0 C15,-15 35,-15 50,0 C35,15 15,15 0,0 Z" strokeWidth="1.6"/><circle cx="25" cy="-15" r="2.2" fill="currentColor" className={styles.ornamentJewel}/></g>
                            <g className={`${styles.ornament} ${styles.rightOrnament}`} transform="translate(96 50) scale(0.7) rotate(90)"><path d="M0,0 C15,-15 35,-15 50,0 C35,15 15,15 0,0 Z" strokeWidth="1.6"/><circle cx="25" cy="-15" r="2.2" fill="currentColor" className={styles.ornamentJewel}/></g>
                        </g>
                        {/* Clock hands */}
                        <g mask={`url(#${maskId})`} className={styles.mirrorContent} opacity={crestOnly ? '0.32' : '0.15'} fill="rgba(var(--text-secondary-rgb), 0.7)">
                            <line x1="50" y1="50" x2="50" y2="31" stroke="currentColor" strokeWidth="1.4" className={styles.hourHand} />
                            <line x1="50" y1="50" x2="68" y2="50" stroke="currentColor" strokeWidth="1" className={styles.minuteHand}/>
                        </g>
                    </g> {/* End Mirror Group */}

                    {/* Inline wordmark for footer / full-logo usage */}
                    {!crestOnly && (
                        <g className={styles.textGroup}>
                            <text
                                x="110"
                                y="55"
                                dominantBaseline="middle"
                                textAnchor="start"
                                fontFamily="var(--font-heading-blog, 'Playfair Display', serif)"
                                fontSize="40"
                                fontWeight="700"
                                fill="currentColor"
                                letterSpacing="2"
                                className={styles.logoText}
                                filter={`url(#${glowFilterId})`}
                            >
                                <tspan>The Looking Glass</tspan>
                                <animate attributeName="opacity" from="1" to="0.85" dur="0.4s" begin="mouseenter" fill="freeze" />
                                <animate attributeName="opacity" from="0.85" to="1" dur="0.4s" begin="mouseleave" fill="freeze" />
                            </text>
                        </g>
                    )}
                </g>
            </svg>
            {!crestOnly && <span className="sr-only">Looking Glass Chronicles</span>}
        </div>
    );
};

export default LookingGlassLogo;