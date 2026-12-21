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
import {
  BLOG_ADSENSE_CLIENT,
  BLOG_ADSENSE_MIN_WORDS,
  BLOG_ADSENSE_SLOT,
  PUBLIC_PATHS,
} from '@/lib/analytics/settings';

type AdQueue = { push: (unit: Record<string, unknown>) => unknown };
type WindowWithAds = Window & { adsbygoogle?: AdQueue };

const ADSENSE_SRC = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${BLOG_ADSENSE_CLIENT}`;

/** How long a unit waits once near the visible viewport before collapsing if Google has not filled it. */
const WAIT_MS = 10_000;

/** Explicit vertical pixel distance (~1–1.5 desktop screens) so IntersectionObserver never resolves % against width. */
const NEAR_VERTICAL_PX = 900;
const NEAR_MARGIN = `${NEAR_VERTICAL_PX}px 0px`;

const ADSENSE_COOKIE_NAMES = ['__gads', '__gpi', '__eoi'] as const;

/**
 * True only on individual non-synthetic blog article routes (`/blog/[category]/[slug]`), never on `/`, `/blog`,
 * `/blog/[category]`, or `/blog/synthetic/*`.
 */
export function isBlogArticlePath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  if (!/^\/blog\/[^/]+\/[^/]+\/?$/.test(pathname)) return false;
  return !/^\/blog\/synthetic(\/|$)/i.test(pathname);
}

/**
 * True when the visitor has affirmatively turned on `measure` under the current consent scope, no Global Privacy
 * Control or Do Not Track signal is active, and the current address is an eligible non-synthetic blog article route.
 */
export function consentAllowsBlogAds(
  pathname: string | null | undefined,
  category?: string,
  wordCount?: number,
): boolean {
  if (!isBlogArticlePath(pathname)) return false;
  if (category !== undefined && category.toLowerCase() === 'synthetic') return false;
  if (wordCount !== undefined && wordCount < BLOG_ADSENSE_MIN_WORDS) return false;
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

/**
 * Removes any loaded or pending AdSense script tag, resets the window queue so late callbacks cannot push new ad
 * requests after withdrawal, and expires first-party AdSense cookies on the current host and parent domains.
 */
function disarmAdsenseRuntime(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  document
    .querySelectorAll<HTMLScriptElement>(`script[src="${ADSENSE_SRC}"]`)
    .forEach((el) => el.remove());
  const win = window as WindowWithAds;
  win.adsbygoogle = { push: () => undefined };
  try {
    const parts = window.location.hostname.split('.');
    const domains = [''].concat(
      parts.map((_, i) => parts.slice(i).join('.')).filter((d) => d.includes('.')),
    );
    for (const name of ADSENSE_COOKIE_NAMES) {
      for (const domain of domains) {
        document.cookie = `${name}=; Max-Age=0; Path=/${domain === '' ? '' : `; Domain=${domain}`}`;
      }
    }
  } catch {
    // Ignore restricted cookie environments
  }
}

/**
 * Ensures the AdSense script is loaded and invokes `onReady` only while active. If the caller cancels (on unmount or
 * consent withdrawal) before a newly appended script finishes loading, its pending tag is removed without firing `onReady`.
 */
function loadAdsenseScript(onReady: () => void, onFailed: () => void): () => void {
  let cancelled = false;
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${ADSENSE_SRC}"]`);
  if (existing) {
    if (existing.dataset.loaded === '1') {
      queueMicrotask(() => {
        if (!cancelled) onReady();
      });
      return () => {
        cancelled = true;
      };
    }
    const handleLoad = () => {
      existing.dataset.loaded = '1';
      if (!cancelled) onReady();
    };
    const handleError = () => {
      if (!cancelled) onFailed();
    };
    existing.addEventListener('load', handleLoad, { once: true });
    existing.addEventListener('error', handleError, { once: true });
    return () => {
      cancelled = true;
      existing.removeEventListener('load', handleLoad);
      existing.removeEventListener('error', handleError);
    };
  }

  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = ADSENSE_SRC;
  const handleLoad = () => {
    script.dataset.loaded = '1';
    if (!cancelled) onReady();
  };
  const handleError = () => {
    script.remove();
    if (!cancelled) onFailed();
  };
  script.addEventListener('load', handleLoad, { once: true });
  script.addEventListener('error', handleError, { once: true });
  document.head.appendChild(script);

  return () => {
    cancelled = true;
    script.removeEventListener('load', handleLoad);
    script.removeEventListener('error', handleError);
    if (script.dataset.loaded !== '1') {
      script.remove();
    }
  };
}

interface BlogAdsenseSlotProps {
  pathname: string;
  category?: string;
  wordCount?: number;
}

function BlogAdsenseSlot({ pathname, category, wordCount }: BlogAdsenseSlotProps) {
  const insRef = useRef<HTMLModElement>(null);
  const askedRef = useRef(false);
  const collapsedRef = useRef(false);
  const [state, setState] = useState<'waiting' | 'filled' | 'none'>('waiting');

  const collapse = () => {
    collapsedRef.current = true;
    setState('none');
  };

  useEffect(() => {
    const el = insRef.current;
    if (!el) return;
    let observer: MutationObserver | null = null;
    const syncStatus = () => {
      if (collapsedRef.current) return;
      const status = el.dataset.adStatus;
      if (!status) return;
      if (status === 'filled') {
        setState((prev) => (prev === 'none' ? 'none' : 'filled'));
      } else {
        collapse();
        observer?.disconnect();
      }
    };
    syncStatus();
    observer = new MutationObserver(syncStatus);
    observer.observe(el, { attributes: true, attributeFilter: ['data-ad-status'] });
    return () => observer?.disconnect();
  }, []);

  useEffect(() => {
    if (askedRef.current) return;
    askedRef.current = true;
    let disposed = false;
    const win = window as WindowWithAds;
    if (!Array.isArray(win.adsbygoogle) && typeof win.adsbygoogle?.push !== 'function') {
      win.adsbygoogle = [] as unknown as AdQueue;
    }
    const cancelLoad = loadAdsenseScript(
      () => {
        if (disposed || collapsedRef.current || !consentAllowsBlogAds(pathname, category, wordCount)) {
          return;
        }
        const el = insRef.current;
        if (!el || el.dataset.adsbygoogleStatus) return;
        try {
          const queue = (win.adsbygoogle ??= [] as unknown as AdQueue);
          queue.push({});
        } catch {
          collapse();
        }
      },
      () => {
        if (!disposed) collapse();
      },
    );
    return () => {
      disposed = true;
      cancelLoad();
    };
  }, [pathname, category, wordCount]);

  useEffect(() => {
    const el = insRef.current;
    if (!el) return;
    let near = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      if (collapsedRef.current) {
        clearTimeout(timer);
        timer = undefined;
        return;
      }
      if (near && document.visibilityState === 'visible') {
        timer ??= setTimeout(() => {
          if (el.dataset.adStatus !== 'filled') {
            collapse();
          }
        }, WAIT_MS);
      } else {
        clearTimeout(timer);
        timer = undefined;
      }
    };

    let cleanupProximity: () => void;
    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          near = true;
          observer.disconnect();
          settle();
        },
        { rootMargin: NEAR_MARGIN },
      );
      observer.observe(el);
      cleanupProximity = () => observer.disconnect();
    } else {
      const checkScrollProximity = () => {
        if (near) return;
        const rect = el.getBoundingClientRect();
        if (rect.top <= window.innerHeight + NEAR_VERTICAL_PX && rect.bottom >= -NEAR_VERTICAL_PX) {
          near = true;
          window.removeEventListener('scroll', checkScrollProximity);
          window.removeEventListener('resize', checkScrollProximity);
          settle();
        }
      };
      window.addEventListener('scroll', checkScrollProximity, { passive: true });
      window.addEventListener('resize', checkScrollProximity, { passive: true });
      checkScrollProximity();
      cleanupProximity = () => {
        window.removeEventListener('scroll', checkScrollProximity);
        window.removeEventListener('resize', checkScrollProximity);
      };
    }

    document.addEventListener('visibilitychange', settle);
    return () => {
      cleanupProximity();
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

export interface BlogAdsenseUnitProps {
  category?: string;
  wordCount?: number;
}

export default function BlogAdsenseUnit({ category, wordCount }: BlogAdsenseUnitProps = {}) {
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);
  const wasAllowedRef = useRef(false);

  useEffect(() => {
    const sync = () => {
      const next = consentAllowsBlogAds(pathname, category, wordCount);
      if (wasAllowedRef.current && !next) {
        disarmAdsenseRuntime();
      }
      wasAllowedRef.current = next;
      setAllowed(next);
    };
    sync();
    return subscribeChoice(sync);
  }, [pathname, category, wordCount]);

  if (!allowed || !pathname) return null;
  return <BlogAdsenseSlot key={pathname} pathname={pathname} category={category} wordCount={wordCount} />;
}
