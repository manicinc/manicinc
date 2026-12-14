// src/components/EmailOctopusForm.tsx
'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { track } from '@framerslab/analytics-consent';
import { NEWSLETTER_WORDS } from '@/lib/newsletterWords';

interface EmailOctopusFormProps {
  formId: string;
  className?: string;
  variant?: 'main' | 'blog';
  showTitle?: boolean;
  /** Called once, when the visitor first acts on the form. */
  onRequest?: () => void;
}

export default function EmailOctopusForm({ 
  formId,
  className = '',
  variant = 'main',
  showTitle = true,
  onRequest
}: EmailOctopusFormProps) {

  const containerRef = useRef<HTMLDivElement | null>(null);
  const fieldRef = useRef<HTMLInputElement | null>(null);
  const fieldId = useId();
  // EmailOctopus's form script, and the Google reCAPTCHA it brings, load only when the visitor acts on this form:
  // clicking or tapping into its email field, typing in it, or pressing its button. Seeing the form, scrolling,
  // clicking elsewhere or moving the keyboard focus through the field loads nothing, and no preconnect points at their
  // hosts before then. A privacy signal does not stop it: the visitor asked.
  // attempt counts the loads asked for; after a failed load, pressing the button asks again.
  const [attempt, setAttempt] = useState(0);
  const [embedded, setEmbedded] = useState(false);
  const [failed, setFailed] = useState(false);
  const requested = attempt > 0;

  const request = () => {
    if (requested) return;
    setAttempt(1);
    onRequest?.();
  };

  const retry = () => {
    setFailed(false);
    setAttempt((n) => n + 1);
  };

  useEffect(() => {
    if (attempt === 0) return;
    const container = containerRef.current;
    if (!container) return;

    // Clear any existing content to prevent duplicates
    container.innerHTML = '';

    const script = document.createElement('script');
    script.src = `https://eocampaign1.com/form/${formId}.js`;
    script.async = true;
    script.setAttribute('data-form', formId);
    script.onerror = () => {
      console.warn('EmailOctopus script failed to load');
      setFailed(true);
    };
    container.appendChild(script);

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

    // When the embed's form appears: the address typed so far goes into its field, the field takes the focus, and
    // the site's own field gives way to it. Its submit is tracked once.
    let adopted = false;
    const adopt = () => {
      if (adopted) return;
      const formEl = container.querySelector('form');
      if (!formEl) return;
      adopted = true;
      formEl.addEventListener('submit', () => {
        track('newsletter_submit', { provider: 'emailoctopus', form_id: formId, variant });
      }, { once: true });
      const typed = fieldRef.current?.value ?? '';
      const theirs = emailFieldOf(formEl);
      if (theirs) {
        if (typed && !theirs.value) theirs.value = typed;
        theirs.focus();
      }
      setEmbedded(true);
    };

    // Detect the success message the embed injects after a sign-up.
    const observer = new MutationObserver((mutations) => {
      demoteHeadings();
      adopt();
      for (const m of mutations) {
        for (const node of Array.from(m.addedNodes)) {
          if (!(node instanceof HTMLElement)) continue;
          const success =
            node.closest?.('.emailoctopus-success-message') ||
            node.querySelector?.('.emailoctopus-success-message') ||
            node.classList?.contains('emailoctopus-success-message');
          if (success) {
            track('newsletter_signup_success', { provider: 'emailoctopus', form_id: formId, variant });
            observer.disconnect();
            return;
          }
        }
      }
    });
    observer.observe(container, { childList: true, subtree: true });
    adopt();

    return () => {
      observer.disconnect();
      // Remove injected script node for safety (form markup remains)
      if (script.parentNode === container) container.removeChild(script);
    };
  }, [attempt, formId, variant]);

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

      {/* The site's own field and button, until the visitor acts on them; then EmailOctopus's form replaces them. */}
      {!embedded && (
        <form
          className="newsletter-request"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (failed) retry();
            else request();
          }}
        >
          <label htmlFor={fieldId} className="sr-only">Email address</label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              ref={fieldRef}
              id={fieldId}
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              onPointerDown={request}
              onChange={request}
              className="min-w-0 flex-1 rounded-lg border border-border bg-bg-secondary px-4 py-3 text-base text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-burgundy"
            />
            <button
              type="submit"
              className="rounded-lg bg-accent-burgundy px-6 py-3 text-base font-medium text-white transition-colors hover:bg-accent-highlight"
            >
              Subscribe
            </button>
          </div>
          {requested && !failed && (
            <p className="mt-3 text-sm text-text-secondary" role="status">Loading the sign-up form</p>
          )}
          {failed && (
            <p className="mt-3 text-sm text-text-secondary" role="status">The sign-up form did not load. Press Subscribe to try again.</p>
          )}
        </form>
      )}

      {/* Container for the EmailOctopus script */}
      <div ref={containerRef} className="emailoctopus-script-container" />
      <style>{`.emailoctopus-script-container h1, .emailoctopus-script-container h2 { display: none !important; } .emailoctopus-script-container, .emailoctopus-script-container form { max-width: 100%; box-sizing: border-box; } .emailoctopus-script-container * { max-width: 100%; box-sizing: border-box; }`}</style>

      {/* The provider, named before anything of theirs loads */}
      <p className="mt-4 text-sm text-text-muted text-center">
        {NEWSLETTER_WORDS.provider} {NEWSLETTER_WORDS.loads} Unsubscribe at any time.
        {' '}
        <a href="/privacy" className="text-accent-burgundy hover:text-accent-highlight underline">
          Privacy Policy
        </a>
      </p>
    </div>
  );
}
/**
 * The embed's email field: one of type email, else one whose name, id or autocomplete says email, else its only
 * text field.
 */
function emailFieldOf(formEl: HTMLFormElement): HTMLInputElement | null {
  const byType = formEl.querySelector<HTMLInputElement>('input[type="email"]');
  if (byType) return byType;
  const byName = formEl.querySelector<HTMLInputElement>(
    'input[name*="email" i], input[id*="email" i], input[autocomplete="email"]',
  );
  if (byName) return byName;
  const text = formEl.querySelectorAll<HTMLInputElement>('input:not([type]), input[type="text"]');
  return text.length === 1 ? text[0] : null;
}
