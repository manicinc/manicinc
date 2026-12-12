// src/components/FooterBranding.tsx
'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import LookingGlassLogo from '../Nav/LookingGlassLogo/LookingGlassLogo';
import ManicAgencyLogo from '../Nav/ManicAgencyLogo';

const FooterBranding = () => {
  const pathname = usePathname();
  const isBlog = pathname.startsWith('/blog');

  // Conditional logo component
  const BrandLogo = isBlog ? () => (
    <div className="looking-glass-wrapper mb-1">
      <LookingGlassLogo scale={0.85} /> {/* Slightly smaller for footer */}
    </div>
  ) : () => (
    <Link href="/" aria-label="Manic Agency Home" className="inline-block footer-logo">
       <ManicAgencyLogo />
    </Link>
  );

  // Conditional branding content
  const brandName = isBlog ? "Looking Glass" : "Manic Agency";
  const tagline = isBlog ? "Curiouser and curiouser..." : "Metaverses intersect here";

  return (
    <div className="footer-branding text-center">
      <div className="mb-3">
        <BrandLogo />
      </div>
      
      {/* Brand name: the blog's Looking Glass mark has no wordmark; the Manic logo already spells the name */}
      {isBlog && <h3 className={`
        text-lg font-bold mb-1 
        transition-colors duration-300
        ${isBlog 
          ? 'font-script-blog text-[color:var(--text-heading,var(--text-primary))]' 
          : 'font-display text-[color:var(--text-primary)] hover:text-[color:var(--accent-primary)]'}
      `}>
        {brandName}
      </h3>}
      
      {/* Tagline with conditional styling */}
      <p className={`
        text-sm tracking-wide text-[color:var(--text-primary)]
        ${isBlog ? 'font-meta-blog italic' : 'font-mono'}
      `}>
        {tagline}
      </p>
    </div>
  );
};

export default FooterBranding;