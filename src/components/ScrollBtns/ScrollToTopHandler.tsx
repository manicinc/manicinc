// src/components/ScrollBtns/ScrollToTopHandler.tsx
"use client";

import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import ScrollToTop from './ScrollToTop';

export default function ScrollToTopHandler() {
  const [showBackToTop, setShowBackToTop] = useState(false);
  const shownRef = useRef(false);
  const pathname = usePathname();

  const isBlogPage = Boolean(pathname?.startsWith('/blog') && !pathname?.endsWith('/blog'));
  const shouldShowButton = !isBlogPage;

  useEffect(() => {
    if (!shouldShowButton) return;

    let rafId = 0;
    const check = () => {
      rafId = 0;
      const next = window.scrollY > 300;
      if (next !== shownRef.current) {
        shownRef.current = next;
        setShowBackToTop(next);
      }
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(check);
      }
    };

    check();
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [shouldShowButton]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!shouldShowButton) return null;

  return (
    <ScrollToTop
      type="other"
      showBackToTop={showBackToTop}
      scrollToTop={scrollToTop}
    />
  );
}
