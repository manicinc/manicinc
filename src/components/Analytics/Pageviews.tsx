'use client';
/**
 * One page view per path the router lands on (`Pageview` from @framerslab/analytics-consent/react): the path alone,
 * sent to each layer the visitor's answer allows. The bootstrap turns GA4's own page views off.
 */
import { Pageview } from '@framerslab/analytics-consent/react';
import { usePathname } from 'next/navigation';

export default function Pageviews() {
  return <Pageview pathname={usePathname() ?? '/'} />;
}
