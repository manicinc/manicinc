// src/components/InView.tsx
'use client';

import React from 'react';

type InViewProps = {
  children: React.ReactNode;
  rootMargin?: string;
  once?: boolean;
};

// Sections render in the server HTML at once. Hiding them until they scroll into view left a blank band on
// the home page and broke in-page links (the Services link had no target until the section mounted).
export default function InView({ children }: InViewProps) {
  return <div>{children}</div>;
}
