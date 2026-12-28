// src/components/Nav/NavLogo.tsx
"use client";

import React from 'react';
import Link from 'next/link';
import ManicAgencyLogo from './ManicAgencyLogo';
import LookingGlassLogo from './LookingGlassLogo/LookingGlassLogo';
import styles from './Nav.module.css';

interface NavLogoProps {
    toggleMenu: () => void;
    isBlog?: boolean;
}

const NavLogo: React.FC<NavLogoProps> = ({ toggleMenu, isBlog }) => {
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
                        <LookingGlassLogo crestOnly />
                        <span className={styles.blogBrandText}>
                            <span className={styles.blogBrandTitle}>The Looking Glass</span>
                            <span className={styles.blogBrandTagline}>
                                <span className={styles.blogTaglineSpark} aria-hidden="true">✧</span>
                                <span>Read impossible things</span>
                            </span>
                        </span>
                    </Link>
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