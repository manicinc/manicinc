// src/app/layout.tsx
import { ReactNode } from "react";
import { Inter, Playfair_Display, IBM_Plex_Mono } from 'next/font/google';

// Import Components & Providers
import { Nav } from "@/components/Nav";
import Footer from "@/components/Footer/Footer";
import LayoutClient from "./LayoutClient"; 
import { ThemeProvider } from '@/context/ThemeContext';
import DynamicFavicon from '@/components/Base/DynamicFavicon';
import ScrollToTopHandler from '@/components/ScrollBtns/ScrollToTopHandler';
import TrailingSlashHandler from '@/components/TrailingSlashHandler';
import { SenderScript } from '@/components/SenderScript';
import DOMErrorBoundary from '@/components/DOMErrorBoundary';
import GlobalDOMErrorHandler from '@/components/GlobalDOMErrorHandler';
import ErrorFallback from '@/components/ErrorFallback';
import type { Metadata, Viewport } from 'next';
import OrganizationSchema from '@/components/SEO/OrganizationSchema';
import WebSiteSchema from '@/components/SEO/WebSiteSchema';
import PrefetchLinks from '@/components/PrefetchLinks';
import ServiceWorkerRegistration from '@/components/ServiceWorkerRegistration';
import SkipToContent from '@/components/SkipToContent';
import { AnalyticsLoaders } from '@framerslab/analytics-consent/react';
import SiteConsentBar from '@/components/Analytics/SiteConsentBar';
import Pageviews from '@/components/Analytics/Pageviews';
import { SITE_ANALYTICS } from '@/lib/analytics/site';
import { ANALYTICS_WORDS } from '@/lib/analytics/settings';
import { LEGACY_ANSWER_SCRIPT } from '@/lib/analytics/legacy';

// Import Styles
import "./styles/globals.css";
import "@framerslab/analytics-consent/consent.css";
import "./styles/consent.css";
import StyledJsxRegistry from "./StyledJsxRegistry";

// Preload critical above-fold images
// Removed critical images preload - og-default.webp is not above-fold
// Only preload actual above-fold hero images

// Import SEO helper
import { rootMetadata } from '@/lib/pageMetadata';

// --- Font Definitions ---
const inter = Inter({ 
  subsets: ['latin'], 
  variable: '--font-body', 
  display: 'swap',
  fallback: ['system-ui', 'arial'] 
});
const playfairDisplay = Playfair_Display({ 
  subsets: ['latin'], 
  weight: ['700'], 
  variable: '--font-heading-blog', 
  display: 'swap',
  fallback: ['Georgia', 'Times New Roman', 'serif'],
  preload: false // blog headings only: not worth a preload on every page
});
const ibmPlexMono = IBM_Plex_Mono({ 
  subsets: ['latin'], 
  weight: ['400', '600'], 
  variable: '--font-mono', 
  display: 'swap',
  fallback: ['Consolas', 'Monaco', 'monospace'],
  preload: true
});

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FBF6EF' },
    { media: '(prefers-color-scheme: dark)', color: '#22182B' },
  ],
  initialScale: 1,
  maximumScale: 5, // Allow zooming up to 5x for accessibility
  userScalable: true, // Allow user to zoom for accessibility
  width: 'device-width',
};

// Generate default metadata for the root layout
export const metadata: Metadata = rootMetadata;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`
            ${inter.variable}
            ${playfairDisplay.variable}
            ${ibmPlexMono.variable}
        `} suppressHydrationWarning>
      <head>
        {/* Other sites, the analytics services among them, see this site's origin as the referrer, never a page's path or query. */}
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        <meta name="google-adsense-account" content="ca-pub-2980736763694584" />

        {/* No preconnect to another host: analytics hosts load after consent, and the newsletter's EmailOctopus host
            only when the visitor uses its form. */}

        {/* With JavaScript off, nothing reveals content that animates in, so show it as it is. */}
        <noscript dangerouslySetInnerHTML={{ __html: '<style>[style*="opacity:0"],[style*="opacity: 0"]{opacity:1!important;transform:none!important;filter:none!important}</style>' }} />

        {/* Critical CSS for fast initial paint */}
        <style dangerouslySetInnerHTML={{ __html: `
          /* Critical CSS - Inline in <head> for fast initial paint */
          *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}:root{--bg-primary:#fbf6ef;--bg-primary-rgb:251,246,239;--text-primary:#2b231d;--text-primary-rgb:43,35,29;--accent-primary:#61431f;--accent-highlight:#155043;--header-height:56px;--container-max:1200px;--content-max:900px;--font-body:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;--font-heading:var(--font-body);--transition-fast:150ms ease;--transition-base:250ms ease}@media (prefers-color-scheme:dark){:root{--bg-primary:#22182b;--bg-primary-rgb:34,24,43;--text-primary:#f5f0e6;--text-primary-rgb:245,240,230;--accent-primary:#e4b584}}html.dark{--bg-primary:#22182b;--bg-primary-rgb:34,24,43;--text-primary:#f5f0e6;--text-primary-rgb:245,240,230;--accent-primary:#e4b584;--accent-highlight:#7de8c9}html.light{--bg-primary:#fbf6ef;--bg-primary-rgb:251,246,239;--text-primary:#2b231d;--text-primary-rgb:43,35,29;--accent-primary:#61431f;--accent-highlight:#155043}html{background-color:var(--bg-primary);color:var(--text-primary);font-family:var(--font-body);line-height:1.6;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}body{margin:0;min-height:100vh;background-color:var(--bg-primary)}nav{position:sticky;top:0;z-index:100;background:rgba(var(--bg-primary-rgb),0.95);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);height:var(--header-height);border-bottom:1px solid rgba(var(--text-primary-rgb),0.1)}footer nav,.blog-sidebar nav,.mobile-toc-overlay nav{position:static;height:auto;border-bottom:0;background:none;backdrop-filter:none;-webkit-backdrop-filter:none;z-index:auto}.container{max-width:var(--container-max);margin:0 auto;padding:0 1rem}.hero-section{padding:4rem 1rem;min-height:calc(100vh - var(--header-height));display:flex;align-items:center}h1{font-size:clamp(2rem,5vw,4rem);font-weight:700;line-height:1.1;margin-bottom:1rem}h2{font-size:clamp(1.5rem,4vw,2.5rem);font-weight:600;line-height:1.2;margin-bottom:0.75rem}p{margin-bottom:1rem;line-height:1.6}a{color:var(--accent-primary);text-decoration:none;transition:color var(--transition-fast)}a:hover{color:var(--accent-highlight)}.btn{display:inline-flex;align-items:center;gap:0.5rem;padding:0.75rem 1.5rem;background:var(--accent-primary);color:var(--bg-primary);border:none;border-radius:0.5rem;font-weight:500;cursor:pointer;transition:all var(--transition-base)}.btn:hover{background:var(--accent-highlight);transform:translateY(-2px)}.skeleton{background:linear-gradient(90deg,rgba(var(--text-primary-rgb),0.1) 25%,rgba(var(--text-primary-rgb),0.2) 50%,rgba(var(--text-primary-rgb),0.1) 75%);background-size:200% 100%;animation:loading 1.5s ease-in-out infinite;border-radius:0.25rem}@keyframes loading{0%{background-position:200% 0}100%{background-position:-200% 0}}img{max-width:100%;height:auto;display:block}img[loading="lazy"]{background:rgba(var(--text-primary-rgb),0.1)}@media (max-width:768px){.hero-section{padding:2rem 1rem}h1{font-size:2rem}.hide-mobile{display:none}}@media (min-width:769px){.hide-desktop{display:none}}.will-change-transform{will-change:transform}@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:0.01ms!important;animation-iteration-count:1!important;transition-duration:0.01ms!important}}
        ` }} />
        
        {/* Content Security Policy - Conditional for dev vs production */}
        {process.env.NODE_ENV === 'development' ? (
          // Development - Very permissive CSP (allows everything for debugging)
          <meta 
            httpEquiv="Content-Security-Policy" 
            content="default-src * 'unsafe-eval' 'unsafe-inline'; script-src * 'unsafe-inline' 'unsafe-eval'; style-src * 'unsafe-inline'; img-src * data: blob:; font-src * data:; connect-src *; frame-src *;" 
          />
        ) : (
          // Production: GitHub Pages behind Cloudflare. EmailOctopus and its reCAPTCHA (www.recaptcha.net),
          // Giscus comments, and the analytics and blog AdSense hosts that load only after consent.
          <meta 
            httpEquiv="Content-Security-Policy" 
            content="default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google.com https://www.gstatic.com https://www.recaptcha.net https://pagead2.googlesyndication.com https://*.googlesyndication.com https://googleads.g.doubleclick.net https://*.doubleclick.net https://tpc.googlesyndication.com https://adservice.google.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://*.adtrafficquality.google https://www.clarity.ms https://*.clarity.ms https://analytics.manic.agency https://eocampaign1.com https://*.eocampaign1.com https://emailoctopus.com https://*.emailoctopus.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://eocampaign1.com https://*.eocampaign1.com; img-src 'self' data: https: blob:; font-src 'self' data: https://fonts.gstatic.com https://www.gstatic.com https://eocampaign1.com; connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.google.com https://www.gstatic.com https://www.recaptcha.net https://pagead2.googlesyndication.com https://*.googlesyndication.com https://googleads.g.doubleclick.net https://*.doubleclick.net https://tpc.googlesyndication.com https://adservice.google.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://*.adtrafficquality.google https://*.clarity.ms https://c.bing.com https://analytics.manic.agency https://api.web3forms.com https://api.github.com https://eocampaign1.com https://*.eocampaign1.com https://emailoctopus.com https://*.emailoctopus.com https://static.cloudflareinsights.com https://cloudflareinsights.com; frame-src 'self' https://www.google.com https://www.gstatic.com https://www.recaptcha.net https://pagead2.googlesyndication.com https://*.googlesyndication.com https://googleads.g.doubleclick.net https://*.doubleclick.net https://tpc.googlesyndication.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://*.adtrafficquality.google https://giscus.app https://eocampaign1.com https://*.eocampaign1.com https://emailoctopus.com https://*.emailoctopus.com;" 
          />
        )}
        
        {/* Cloudflare optimizations - only in production */}
        {process.env.NODE_ENV !== 'development' && (
          <>
            <meta name="cf-visitor" content='{"scheme":"https"}' />
            <meta httpEquiv="X-Forwarded-Proto" content="https" />
          </>
        )}
        
        {/* The analytics bootstrap, after the policy above that names the hosts it may load: it reads the visitor's
            stored answer and the browser's privacy signal before the page's own scripts run, then loads the cookieless
            count and, only under their purpose's yes, Google Analytics and Clarity. The site is a static export, so no
            request reaches this script and nobody is signed in. */}
        {SITE_ANALYTICS && (
          <>
            {/* The earlier banners' answer, read once before the bootstrap: a refusal carries, a yes does not. */}
            <script dangerouslySetInnerHTML={{ __html: LEGACY_ANSWER_SCRIPT }} />
            <AnalyticsLoaders config={SITE_ANALYTICS.config} nonce={undefined} gpcHeader={false} signedIn={false} account={null} scope={SITE_ANALYTICS.scope} />
          </>
        )}

        <script dangerouslySetInnerHTML={{ __html: `
        (function() {
          try {
            // Don't run this script during server-side rendering
            if (typeof window === 'undefined' || typeof document === 'undefined') return;
            
            // 1. Check localStorage - the source of truth for user preference
            let storedTheme = localStorage.getItem('theme');
            
            // 2. If no stored theme, check system preference
            if (!storedTheme) {
              const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
              storedTheme = systemPrefersDark ? 'dark' : 'light';
              // Save this to localStorage for next time
              localStorage.setItem('theme', storedTheme);
            }
            
            // Wait for DOM to be ready
            const applyTheme = () => {
              // Safety check that DOM is ready
              if (!document || !document.documentElement) return;
              
              // 3. Ensure clean state
              document.documentElement.classList.remove('dark', 'light');
              
              // 4. Apply theme class and colorScheme
              document.documentElement.classList.add(storedTheme);
              document.documentElement.style.colorScheme = storedTheme;
              
              // 5. Apply immediate colors to prevent flash - only to html element
              if (storedTheme === 'dark') {
                document.documentElement.style.setProperty('background-color', '#22182b', 'important');
                document.documentElement.style.setProperty('color', '#f5f0e6', 'important');
              } else {
                document.documentElement.style.setProperty('background-color', '#fbf6ef', 'important');
                document.documentElement.style.setProperty('color', '#2b231d', 'important');
              }
              
              // 6. Store for React
              window.__NEXT_THEME_INITIAL = storedTheme;

              // 7. Mark theme as loaded synchronously so the body becomes visible
              // immediately with the correct background — without this, the body
              // stays opacity:0 until React hydrates, causing a flash of html bg.
              document.documentElement.setAttribute('data-theme-loaded', 'true');
            };

            // Apply theme immediately
            applyTheme();
            
            // Also apply after DOM is fully loaded (for safety)
            if (document.readyState === 'loading') {
              document.addEventListener('DOMContentLoaded', applyTheme);
            }
            
          } catch (e) {
            console.error('Theme initialization error:', e);
            // Fallback to light - only set on html element
            if (document && document.documentElement) {
              document.documentElement.classList.add('light');
              document.documentElement.style.setProperty('background-color', '#fbf6ef', 'important');
              document.documentElement.style.setProperty('color', '#2b231d', 'important');
            }
          }
        })();
      `}} />
      </head>
      <body data-clarity-mask="True">
        {/* data-clarity-mask: Clarity masks every piece of text on the page (it records only after a yes to recordings). */}
        <StyledJsxRegistry>
        {/* Structured Data for SEO */}
        <OrganizationSchema />
        <WebSiteSchema />
        
        <DOMErrorBoundary fallback={<ErrorFallback />}>
          <ThemeProvider>
            <GlobalDOMErrorHandler />
            <TrailingSlashHandler />
            <DynamicFavicon />
            <PrefetchLinks />
            <ServiceWorkerRegistration />
            <SkipToContent />
            <Nav />
            <main role="main" id="main-content">{children}</main>
            <Footer analyticsChoices={SITE_ANALYTICS !== null} />
            <ScrollToTopHandler />
            {SITE_ANALYTICS && (
              <SiteConsentBar words={ANALYTICS_WORDS} purposes={SITE_ANALYTICS.purposes} publicPaths={SITE_ANALYTICS.config.publicPaths} scope={SITE_ANALYTICS.scope} />
            )}
            <Pageviews />
            <LayoutClient />
          </ThemeProvider>
        </DOMErrorBoundary>
        </StyledJsxRegistry>
      </body>
    </html>
  );
}