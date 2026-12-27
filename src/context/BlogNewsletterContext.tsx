'use client';

import React, { createContext, useCallback, useContext, useMemo } from 'react';

interface BlogNewsletterContextType {
  markAsSignedUp: () => void;
  showModal: boolean;
  closeModal: () => void;
  neverShowAgain: () => void;
}

const noop = () => {};
const BlogNewsletterContext = createContext<BlogNewsletterContextType | null>(null);

export function useBlogNewsletterContext() {
  const context = useContext(BlogNewsletterContext);
  if (!context) {
    throw new Error('useBlogNewsletterContext must be used within a BlogNewsletterProvider');
  }
  return context;
}

interface BlogNewsletterProviderProps {
  children: React.ReactNode;
}

export function BlogNewsletterProvider({ children }: BlogNewsletterProviderProps) {
  const markAsSignedUp = useCallback(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('manic_blog_newsletter_subscribed', 'true');
      }
    } catch {
      /* storage unavailable */
    }
  }, []);

  const value = useMemo<BlogNewsletterContextType>(
    () => ({
      markAsSignedUp,
      showModal: false,
      closeModal: noop,
      neverShowAgain: noop,
    }),
    [markAsSignedUp],
  );

  return (
    <BlogNewsletterContext.Provider value={value}>
      {children}
    </BlogNewsletterContext.Provider>
  );
}
