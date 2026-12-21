'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  currentScope,
  currentScopeBefore,
  publicAddress,
  readDevice,
  scopedPurposes,
  signalOff,
  storage,
  subscribeChoice,
  type RuntimeWindow,
} from '@framerslab/analytics-consent';
import { BLOG_ADSENSE_CLIENT, BLOG_ADSENSE_SLOT, PUBLIC_PATHS } from '@/lib/analytics/settings';

type AdQueue = { push: (unit: Record<string, unknown>) => unknown };
type WindowWithAds = Window & { adsbygoogle?: AdQueue };

const ADSENSE_SRC = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${BLOG_ADSENSE_CLIENT}`;

/** How long a unit waits once near the visible viewport before collapsing if Google has not filled it. */
const WAIT_MS = 10_000;

/** Matches Google's desktop lazy-fetch margin (three screens) so the wait starts only once Google can have asked. */
const NEAR_MARGIN = '300%';

/** True only on individual blog article routes (`/blog/[category]/[slug]`), never on `/`, `/blog`, or `/blog/[category]`. */
export function isBlogArticlePath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return /^\/blog\/[^/]+\/[^/]+\/?$/.test(pathname);
}

/**
 * True when the visitor has affirmatively turned on `measure` under the current consent scope, no Global Privacy
 * Control or Do Not Track signal is active, and the current address is a blog article route.
 */
export function consentAllowsBlogAds(pathname: string | null | undefined): boolean {
  if (!isBlogArticlePath(pathname)) return false;
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  const state = (window as RuntimeWindow).__analytics;
  if (
    state?.signalled === true ||
    signalOff({ globalPrivacyControl: nav.globalPrivacyControl, doNotTrack: nav.doNotTrack })
  ) {
    return false;
  }
  const scope = currentScope();
  if (scope === null || state?.token === true) return false;
  if (!publicAddress(pathname!, PUBLIC_PATHS)) return false;
  const device = readDevice(storage());
  if (device.purposes === null) return false;
  const active = scopedPurposes(device.purposes, device.scope, scope, currentScopeBefore());
  return active.has('measure');
}

function loadAdsenseScript(failed: () => void): void {
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${ADSENSE_SRC}"]`);
  if (existing) {
    existing.addEventListener('error', failed, { once: true });
    return;
  }
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = ADSENSE_SRC;
  script.addEventListener(
    'error',
    () => {
      script.remove();
      failed();
    },
    { once: true },
  );
  document.head.appendChild(script);
}

function BlogAdsenseSlot() {
  const insRef = useRef<HTMLModElement>(null);
  const askedRef = useRef(false);
  const [state, setState] = useState<'waiting' | 'filled' | 'none'>('waiting');

  useEffect(() => {
    const el = insRef.current;
    if (!el) return;
    const syncStatus = () => {
      if (el.dataset.adStatus) {
        setState(el.dataset.adStatus === 'filled' ? 'filled' : 'none');
      }
    };
    syncStatus();
    const observer = new MutationObserver(syncStatus);
    observer.observe(el, { attributes: true, attributeFilter: ['data-ad-status'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (askedRef.current) return;
    askedRef.current = true;
    const fail = () => setState('none');
    try {
      const win = window as WindowWithAds;
      const queue = (win.adsbygoogle ??= [] as unknown as AdQueue);
      loadAdsenseScript(fail);
      queue.push({});
    } catch {
      fail();
    }
  }, []);

  useEffect(() => {
    const el = insRef.current;
    if (!el) return;
    let near = typeof IntersectionObserver === 'undefined';
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      if (near && document.visibilityState === 'visible') {
        timer ??= setTimeout(() => {
          if (el.dataset.adStatus !== 'filled') setState('none');
        }, WAIT_MS);
      } else {
        clearTimeout(timer);
        timer = undefined;
      }
    };
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(
            (entries) => {
              if (!entries.some((entry) => entry.isIntersecting)) return;
              near = true;
              observer?.disconnect();
              settle();
            },
            { rootMargin: NEAR_MARGIN },
          );
    observer?.observe(el);
    if (near) settle();
    document.addEventListener('visibilitychange', settle);
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', settle);
      clearTimeout(timer);
    };
  }, []);

  return (
    <aside
      className={`blog-adsense-unit${state === 'filled' ? ' blog-adsense-unit--filled' : ''}`}
      aria-label="Advertisement"
      data-blog-adsense={state}
      style={state === 'none' ? { display: 'none' } : undefined}
    >
      <p
        className="blog-adsense-label"
        style={state === 'filled' ? undefined : { display: 'none' }}
      >
        Advertisement
      </p>
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={BLOG_ADSENSE_CLIENT}
        data-ad-slot={BLOG_ADSENSE_SLOT}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}

export default function BlogAdsenseUnit() {
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const sync = () => setAllowed(consentAllowsBlogAds(pathname));
    sync();
    return subscribeChoice(sync);
  }, [pathname]);

  if (!allowed || !pathname) return null;
  return <BlogAdsenseSlot key={pathname} />;
}
