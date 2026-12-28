// src/components/Nav/NavLinksDesktop.tsx
import React from 'react';
import Link from 'next/link';
import ThemeToggle from '../Theme/ThemeToggle'; // Standard Toggle
import OrnamentalThemeToggle from '../Theme/OrnamentalThemeToggle'; // Ornate Toggle
import {
    HourglassIcon,
    ServiceHoverAnimation,
    ProjectsHoverAnimation,
    OpenSourceHoverAnimation,
    BlogHoverAnimation
    // Add AboutHoverAnimation etc. if you create specific icons
} from '../Icons'; // Adjust path if needed
import styles from './Nav.module.css';
import { scrollToServicesOnHome } from './helpers';

interface NavLinksDesktopProps {
    isBlog: boolean;
    isActivePath: (path: string) => boolean;
    closeMenu: () => void;
    handleContactClick: () => void;
}

const NavLinksDesktop: React.FC<NavLinksDesktopProps> = ({ isBlog, isActivePath, closeMenu }) => {
    return (
        <div className={`
            flex items-stretch
            gap-x-0.5 xl:gap-x-1.5
            ${styles.navDesktop}
            ${isBlog ? styles.navDesktopBlog : ''}
        `}>
            <a href="/#services"
               className={`${styles.navLink} ${isActivePath('/#services') ? styles.navActive : ''}`}
               data-nav-id="services"
               onClick={(e) => { closeMenu(); scrollToServicesOnHome(e); }}>
                <span className={styles.linkText} data-text="Services">Services</span>
                <ServiceHoverAnimation className={styles.hoverAnimationSvg} />
            </a>

            <Link href="/projects" legacyBehavior>
                <a className={`${styles.navLink} ${isActivePath('/projects') ? styles.navActive : ''}`} data-nav-id="projects" onClick={closeMenu}>
                    <span className={styles.linkText} data-text="Projects">Projects</span>
                    <ProjectsHoverAnimation className={styles.hoverAnimationSvg} />
                </a>
            </Link>

            <Link href="/open-source" legacyBehavior>
                <a className={`${styles.navLink} ${isActivePath('/open-source') ? styles.navActive : ''}`} data-nav-id="open-source" onClick={closeMenu}>
                    <span className={styles.linkText} data-text="Open Source">Open Source</span>
                    <OpenSourceHoverAnimation className={styles.hoverAnimationSvg} />
                </a>
            </Link>

            <Link href="/blog" legacyBehavior>
                <a className={`${styles.navLink} ${styles.navLinkBlog} ${isActivePath('/blog') ? styles.navActive : ''}`} data-nav-id="blog" onClick={closeMenu}>
                    <span className={styles.linkText} data-text="Blog">Blog</span>
                    <BlogHoverAnimation className={styles.hoverAnimationSvg} />
                </a>
            </Link>

            <Link href="/about" legacyBehavior>
                <a className={`${styles.navLink} ${styles.navLinkBlog} ${isActivePath('/about') ? styles.navActive : ''}`} data-nav-id="about" onClick={closeMenu}>
                    <span className={styles.linkText} data-text="About">About</span>
                </a>
            </Link>

            <Link href="/contact" legacyBehavior>
                 <a
                     className={`${styles.contactBtnFinal} ${isBlog ? styles.blogContact : ''} ml-1 xl:ml-2`}
                     data-nav-id="contact"
                     onClick={closeMenu}
                 >
                     <span className={styles.contactText}>
                         Reach Us
                         <HourglassIcon className={styles.hourglassSvg} />
                     </span>
                 </a>
            </Link>

            <div className={`ml-1 xl:ml-2 flex items-center self-center ${styles.themeToggleNavWrapper}`}>
                 {isBlog ? (
                     <OrnamentalThemeToggle size="md" />
                 ) : (
                     <ThemeToggle size="md" />
                 )}
            </div>
        </div>
    );
};

export default NavLinksDesktop;