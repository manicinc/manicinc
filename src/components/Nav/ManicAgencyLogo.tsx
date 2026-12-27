// src/components/Nav/ManicAgencyLogo.tsx
import React from 'react';
import navStyles from './Nav.module.css'; // Import Nav module for styles applied to the SVG

const ManicAgencyLogo = () => {
    // Generate unique IDs for SVG elements to prevent conflicts
    const uniqueId = React.useId ? React.useId().replace(/:/g, '') : Math.random().toString(36).substring(7);
    const gradientId = `manic-grad-${uniqueId}`;
    // const glowFilterId = `logoGlow`; // Define globally if used


    // *** REMOVED the surrounding <Link> component ***
    // The component now directly returns the SVG.
    // The parent component (NavLogo) provides the actual link functionality.
    return (
        <svg
            viewBox="0 0 380 60" // Keep widened viewBox
            preserveAspectRatio="xMidYMid meet"
            // Apply SVG specific class + responsive height/width from Tailwind
            // Keep classes that style the SVG itself.
            // Removed 'group' and wrapper classes that belonged to the Link.
            className={`${navStyles.manicLogoSvg} w-auto h-8 sm:h-9 md:h-9 lg:h-10 xl:h-10 transition-all duration-300 ease-out`}
            aria-hidden="true" // The link in NavLogo provides the accessible name
            xmlns="http://www.w3.org/2000/svg"
            style={{
                fontSize: 'clamp(24px, 4vw, 32px)', // Increased minimum size for mobile
            }}
        >
            <defs>
                {/* Gradient using CSS Variables */}
                <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="var(--accent-primary)" />
                    <stop offset="50%" stopColor="var(--accent-highlight)" />
                    <stop offset="100%" stopColor="var(--accent-secondary)" />
                </linearGradient>
                {/* Define Alert Gradient for PANIC text */}
                <linearGradient id={`${gradientId}-alert`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="var(--accent-alert)" />
                    <stop offset="50%" stopColor="var(--accent-highlight)" />
                    <stop offset="100%" stopColor="var(--accent-secondary)" />
                </linearGradient>
            </defs>

            <g transform="translate(0, 5)">
                {/* Steady brand mark (visible ~99.7% of the 165s cycle) */}
                <text
                    textAnchor="middle" x="190" y="50%" dominantBaseline="central"
                    fontFamily="var(--font-logo, Mona Sans, sans-serif)"
                    fontWeight="900" letterSpacing="3" lengthAdjust="spacingAndGlyphs"
                    fill={`url(#${gradientId})`}
                    className={navStyles.manicSteadyText}
                    style={{ fontSize: 'inherit' }}
                >
                    <tspan>MANIC AGENCY</tspan>
                </text>
                {/* Rare ~2.75-minute glitch flash (~420ms burst, disabled under prefers-reduced-motion) */}
                <text
                    textAnchor="middle" x="190" y="50%" dominantBaseline="central"
                    fontFamily="var(--font-logo, Mona Sans, sans-serif)"
                    fontWeight="900" letterSpacing="3" lengthAdjust="spacingAndGlyphs"
                    fill={`url(#${gradientId}-alert)`}
                    className={navStyles.panicFlashText}
                    aria-hidden="true"
                    style={{ fontSize: 'inherit' }}
                >
                    <tspan>PANIC AGENCY</tspan>
                </text>
            </g>
        </svg>
        // *** REMOVED the sr-only span, label is handled by the Link in NavLogo ***
    );
};

export default ManicAgencyLogo;