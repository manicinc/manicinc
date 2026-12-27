'use client';

import React from 'react';
import { BlogNewsletterProvider } from '@/context/BlogNewsletterContext';

interface BlogNewsletterWrapperProps {
  children: React.ReactNode;
}

export default function BlogNewsletterWrapper({ children }: BlogNewsletterWrapperProps) {
  return (
    <BlogNewsletterProvider>
      {children}
    </BlogNewsletterProvider>
  );
}
