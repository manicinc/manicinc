// src/components/Footer/FooterBranding.tsx
'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ManicAgencyLogo from '../Nav/ManicAgencyLogo';

const FooterBranding = () => {
  const pathname = usePathname();
  const isBlog = pathname.startsWith('/blog');
  const tagline = isBlog
    ? 'The Looking Glass · Engineering & Research'
    : 'Henderson, NV · Los Angeles, CA';

  return (
    <div className="footer-branding text-center">
      <div className="mb-3">
        <Link href="/" aria-label="Manic Agency Home" className="inline-block footer-logo">
          <ManicAgencyLogo />
        </Link>
      </div>
      <p className="text-sm tracking-wide font-mono text-[color:var(--text-primary)]">
        {tagline}
      </p>
    </div>
  );
};

export default FooterBranding;