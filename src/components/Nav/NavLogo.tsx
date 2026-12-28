// src/components/Nav/NavLogo.tsx
"use client";

import React from 'react';
import Link from 'next/link';
import { AnimatedAscii, IconOrnateSearch } from '../Icons';
import ManicAgencyLogo from './ManicAgencyLogo';
import LookingGlassLogo from './LookingGlassLogo/LookingGlassLogo';
import styles from './Nav.module.css';

interface NavLogoProps {
    toggleMenu: () => void;
    isBlog?: boolean;
}

const NavLogo: React.FC<NavLogoProps> = ({ toggleMenu, isBlog }) => {
    const BlogTagline = () => (
        <>
            <IconOrnateSearch className={styles.taglineScopeIcon} aria-hidden="true" />
            <AnimatedAscii chars={['+', '*', '~', '✧', '◈']} interval={180} />
            <span>Read impossible things</span>
        </>
    );

    return (
        <div className={`${!isBlog ? 'flex items-center space-x-2 md:space-x-3' : ''} flex-shrink min-w-0 relative`}>
            {isBlog ? (
                <div className={styles.blogLogoTaglineWrapper} data-brand="looking-glass">
                    <Link
                        href="/"
                        aria-label="The Looking Glass — Return to Manic Agency Home"
                        title="The Looking Glass — Return to Manic Agency Home"
                        className={`${styles.logoLink} ${styles.logoLinkBlog} flex-shrink-0`}
                        onClick={toggleMenu}
                    >
                        <LookingGlassLogo headerMode />
                    </Link>

                    <div className={`${styles.tagline} ${styles.taglineBlog}`}>
                        <BlogTagline />
                    </div>
                </div>
            ) : (
                <>
                    <Link
                        href="/"
                        aria-label="Manic Agency"
                        title="Manic Agency Home"
                        className={`${styles.logoLink} ${styles.logoLinkDefault} flex-shrink-0`}
                        onClick={toggleMenu}
                    >
                        <ManicAgencyLogo />
                    </Link>

                    <span className={`hidden md:inline-block self-center ${styles.dividerGradient}`}></span>
                </>
            )}
        </div>
    );
};

export default NavLogo;