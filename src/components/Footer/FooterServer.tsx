// src/components/Footer/FooterServer.tsx
import React from "react";
import Link from "next/link";
import OrnamentalThemeToggle from "../Theme/OrnamentalThemeToggle";
import { footerNavigationData } from "@/lib/constants";

interface FooterServerProps {
    pathname?: string;
}

const FooterServer = ({ pathname = "/" }: FooterServerProps) => {
    const isBlog = pathname.startsWith('/blog');
    const currentYear = new Date().getFullYear();

    return (
        <footer className={`
            relative overflow-hidden border-t
            py-14 px-6 md:px-16 lg:py-20
            ${isBlog
                ? 'bg-[color:var(--bg-blog-secondary)] border-[color:var(--accent-secondary)] border-opacity-30'
                : 'bg-[color:var(--bg-secondary)] border-[color:var(--bg-tertiary)]'}
            text-[color:var(--text-secondary)]
        `}>
            <div className="max-w-7xl mx-auto relative z-10">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-x-8 gap-y-12 mb-14">
                    {/* Footer Navigation */}
                    <div className="md:col-span-3 grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-10">
                        {footerNavigationData.map((section, index) => (
                            <div key={index} className="footer-column">
                                <h3 className={`footer-heading ${isBlog ? 'blog-footer-heading' : ''}`}>
                                    {section.title}
                                </h3>
                                <ul className="footer-links">
                                    {section.links.map((link, linkIndex) => (
                                        <li key={linkIndex} className="footer-link-item">
                                            {(() => {
                                                const isExternal = /^https?:\/\//i.test(link.href);
                                                const commonProps = {
                                                    className: `footer-link ${isBlog ? 'blog-footer-link' : ''}`
                                                };
                                                return isExternal ? (
                                                    <a
                                                        href={link.href}
                                                        {...commonProps}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        {link.title}
                                                    </a>
                                                ) : (
                                            <Link
                                                href={link.href}
                                                        className={commonProps.className}
                                            >
                                                {link.title}
                                            </Link>
                                                );
                                            })()}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>

                    {/* Connect & Theme */}
                    <div className="md:col-span-1">
                        <h3 className={`footer-heading ${isBlog ? 'blog-footer-heading' : ''}`}>Connect</h3>
                        <div className="flex flex-wrap gap-x-5 gap-y-3 text-xl text-[color:var(--text-secondary)] mb-8">
                            <a href="https://github.com/manicinc" aria-label="GitHub" className={`footer-icon-link no-underline ${isBlog ? 'blog-footer-icon' : ''}`} target="_blank" rel="noopener noreferrer">
                                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
                            </a>
                        </div>
                        
                        <h3 className={`footer-heading ${isBlog ? 'blog-footer-heading' : ''} mt-8`}>Theme</h3>
                        <OrnamentalThemeToggle />
                    </div>
                </div>

                {/* Bottom section */}
                <div className="border-t border-[color:var(--bg-tertiary)] pt-8 text-center space-y-4">
                    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm footer-legal-links">
                        <span>© {currentYear} Manic Agency LLC</span>
                        <span className="hidden md:inline">·</span>
                        <Link href="/privacy" className="footer-legal-link hover:text-[color:var(--accent-secondary)] transition-colors">Privacy</Link>
                        <span className="hidden md:inline">·</span>
                        <Link href="/terms" className="footer-legal-link hover:text-[color:var(--accent-secondary)] transition-colors">Terms</Link>
                        <span className="hidden md:inline">·</span>
                        <Link href="/sitemap" className="footer-legal-link hover:text-[color:var(--accent-secondary)] transition-colors">Sitemap</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default FooterServer;
