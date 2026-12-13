'use client';
/**
 * The library's consent bar with the site's one change of seam: the reload. A yes that turns measurement or recordings
 * on reloads the page so they load (the bootstrap reads the answer at load). While a form on the page holds a message
 * that is not sent yet (the contact form marks itself `data-draft="dirty"`), the page is not reloaded under it: the
 * answer is kept, and those services start at the next page load.
 */
import type { ConsentBarDeps } from '@framerslab/analytics-consent';
import { ConsentBar } from '@framerslab/analytics-consent/react';

function reload(): void {
  if (document.querySelector('form[data-draft="dirty"]') !== null) return;
  window.location.reload();
}

export default function SiteConsentBar(props: Omit<ConsentBarDeps, 'reload' | 'send' | 'root'>) {
  return <ConsentBar {...props} reload={reload} />;
}
