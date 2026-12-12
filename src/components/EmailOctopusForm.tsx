// src/components/EmailOctopusForm.tsx
'use client';

import { useEffect, useRef } from 'react';
import { useAnalytics } from '@/components/Analytics';

interface EmailOctopusFormProps {
  formId: string;
  className?: string;
  variant?: 'main' | 'blog';
  showTitle?: boolean;
}

export default function EmailOctopusForm({ 
  formId,
  className = '',
  variant = 'main',
  showTitle = true
}: EmailOctopusFormProps) {

  const containerRef = useRef<HTMLDivElement | null>(null);
  const loadedRef = useRef(false);
  const scriptRef = useRef<HTMLScriptElement | null>(null);
  const { trackEvent } = useAnalytics();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const loadFormScript = () => {
      if (loadedRef.current) return;
      loadedRef.current = true;

      const container = containerRef.current;
      if (!container) return;

      // Clear any existing content to prevent duplicates
      container.innerHTML = '';

      // Create and inject the EmailOctopus script
      const script = document.createElement('script');
      script.src = `https://eocampaign1.com/form/${formId}.js`;
      script.async = true;
      script.setAttribute('data-form', formId);
      script.onerror = () => {
        console.warn('EmailOctopus script failed to load - this can be expected in build/test environments');
      };
      container.appendChild(script);
      scriptRef.current = script;

      // Cleanup observers/listeners after load
      cleanup();

      // Set up MutationObserver to detect success message injection
      // The embed brings its own h1 title; the page already has its h1 and the
      // section its own title, so the embed's title becomes an h2 and is hidden.
      const demoteHeadings = () => {
        container.querySelectorAll('h1').forEach((h1) => {
          const h2 = document.createElement('h2');
          for (const attr of Array.from(h1.attributes)) h2.setAttribute(attr.name, attr.value);
          h2.innerHTML = h1.innerHTML;
          h1.replaceWith(h2);
        });
      };
      const observer = new MutationObserver((mutations) => {
        demoteHeadings();
        for (const m of mutations) {
          for (const node of Array.from(m.addedNodes)) {
            if (!(node instanceof HTMLElement)) continue;
            const success =
              node.closest?.('.emailoctopus-success-message') ||
              node.querySelector?.('.emailoctopus-success-message') ||
              node.classList?.contains('emailoctopus-success-message');
            if (success) {
              trackEvent('newsletter_signup_success', { provider: 'emailoctopus', form_id: formId, variant });
              observer.disconnect();
              return;
            }
          }
        }
      });
      observer.observe(container, { childList: true, subtree: true });

      // Attempt to attach submit tracking when form appears
      const attachSubmit = () => {
        const formEl = container.querySelector('form');
        if (formEl) {
          formEl.addEventListener('submit', () => {
            trackEvent('newsletter_submit', { provider: 'emailoctopus', form_id: formId, variant });
          }, { once: true });
          return true;
        }
        return false;
      };

      // Try immediately and again after small delay (script might render async)
      if (!attachSubmit()) {
        setTimeout(attachSubmit, 1500);
      }
    };

    // IntersectionObserver: load when visible
    let observer: IntersectionObserver | null = null;
    const observeVisibility = () => {
      if (!containerRef.current || loadedRef.current) return;
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            loadFormScript();
            break;
          }
        }
      }, { rootMargin: '200px 0px' });
      observer.observe(containerRef.current);
    };

    // Interaction fallback: first scroll/click/touch
    const onInteract = () => loadFormScript();

    const addInteractionListeners = () => {
      if (loadedRef.current) return;
      window.addEventListener('scroll', onInteract, { passive: true, once: true });
      window.addEventListener('click', onInteract, { once: true });
      window.addEventListener('touchstart', onInteract, { passive: true, once: true });
      // Idle fallback in case neither visibility nor interaction happens soon
      const idle = (cb: () => void) =>
        ('requestIdleCallback' in window ? (window as any).requestIdleCallback(cb, { timeout: 4000 }) : setTimeout(cb, 3000));
      idle(() => loadFormScript());
    };

    const cleanup = () => {
      if (observer && containerRef.current) {
        try { observer.unobserve(containerRef.current); } catch {}
      }
      observer?.disconnect();
      window.removeEventListener('scroll', onInteract as any);
      window.removeEventListener('click', onInteract as any);
      window.removeEventListener('touchstart', onInteract as any);
    };

    observeVisibility();
    addInteractionListeners();

    return () => {
      cleanup();
      // Remove injected script node for safety (form markup remains)
      const container = containerRef.current;
      const script = scriptRef.current;
      if (container && script && script.parentNode === container) {
        container.removeChild(script);
      }
    };
  }, [formId]);

  const copy = variant === 'blog' ? {
    title: 'Join The Looking Glass',
    subtitle: 'Weekly insights on digital consciousness and creative technology.'
  } : {
    title: 'Subscribe to Our Newsletter',
    subtitle: 'Strategic intelligence on digital transformation and innovation.'
  };

  return (
    <div className={`email-octopus-form ${className}`}>
      {showTitle && (
        <div className="text-center mb-6">
          <h3 className="text-2xl font-display font-bold text-text-primary mb-3">
            {copy.title}
          </h3>
          <p className="text-text-secondary">
            {copy.subtitle}
          </p>
        </div>
      )}

      {/* Container for the EmailOctopus script */}
      <div ref={containerRef} className="emailoctopus-script-container" />
      <style>{`.emailoctopus-script-container h1, .emailoctopus-script-container h2 { display: none !important; } .emailoctopus-script-container, .emailoctopus-script-container form { max-width: 100%; box-sizing: border-box; } .emailoctopus-script-container * { max-width: 100%; box-sizing: border-box; }`}</style>

      {/* Privacy notice */}
      <p className="mt-4 text-sm text-text-muted text-center">
        We respect your privacy. Unsubscribe at any time.
        {' '}
        <a href="/privacy" className="text-accent-burgundy hover:text-accent-highlight underline">
          Privacy Policy
        </a>
      </p>
    </div>
  );
}