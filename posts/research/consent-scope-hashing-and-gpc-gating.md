---
title: "Consent Scope Hashing and Sec-GPC Gating on Static Sites"
date: "2026-11-26"
author: "Johnny Dunn"
category: "research"
tags: ["privacy-engineering", "gpc", "consent-management", "static-export", "web-security", "analytics"]
excerpt: "Designing SHA-256 wording hashes, versioned vendor scopes, and synchronous Global Privacy Control enforcement before third-party scripts execute."
image: "/og-default.webp"
imageAlt: "Manic Agency geometric emblem on warm editorial background"
---

## The Timing Gap in Client-Side Consent Banners

Most React and Next.js sites mount their cookie banner inside a hydrated client component tree while placing third-party tag managers in the document head or a `next/script` tag. On a static export served through a content delivery network, no origin server rewrites the HTML per request. If any third-party analytics, session replay, or advertising script begins fetching before the consent state is evaluated synchronously in `<head>`, network connections carry the visitor's IP address, TLS fingerprint, and `Referer` header to external hosts before a choice exists.

When we unified privacy enforcement across our web properties into `@framerslab/analytics-consent`, we set three non-negotiable invariants:

1. Zero third-party network connections fire on initial visit, after `Reject all`, or whenever the browser asserts Global Privacy Control (`Sec-GPC: 1` / `navigator.globalPrivacyControl === true`) or Do Not Track (`navigator.doNotTrack === '1'`).
2. Consent is stored per functional purpose alongside a cryptographic SHA-256 hash of the exact disclosure sentences the visitor read and a versioned vendor scope string.
3. Withdrawing a purpose revokes runtime consent immediately, removes dynamic vendor script tags, and expires vendor cookies across the current hostname and parent domain levels.

## Synchronous Evaluation Before Hydration

On a static site such as `manic.agency` (built via Next.js static export and served behind Cloudflare), the browser receives immutable HTML. To prevent hydration races, the root layout emits a compact, dependency-free inline bootstrap script inside `<head>` right after the `Content-Security-Policy` meta declaration and before any application chunks run.

The bootstrap reads three inputs synchronously:

- **Browser privacy signals:** Under the W3C [Global Privacy Control specification](https://www.w3.org/TR/gpc/), browsers that transmit the `Sec-GPC: 1` HTTP header also expose `navigator.globalPrivacyControl === true` to scripts. Checking `navigator.globalPrivacyControl === true || navigator.doNotTrack === '1'` at the top of the bootstrap ensures static pages enforce GPC without needing an edge worker to mutate HTML.
- **Stored purpose list:** `localStorage.getItem('analytics_consent_purposes')` holds a comma-joined ordered set of enabled purposes (`count`, `measure`, `record`), paired with Plausible's native `plausible_ignore` objection key for first-party cookieless counts.
- **Stored scope mark:** `localStorage.getItem('analytics_consent_scope')` records which vendors and disclosure revision numbers were active when the visitor gave their answer.

Only when no privacy signal is active, the current pathname belongs to the public route allowlist, no authentication token path is matched, and the stored scope covers every configured vendor at or above its required revision does the bootstrap append third-party tags.

## Why Boolean Consent Flags Age Poorly

A typical cookie banner writes `cookie_consent = "true"` into `localStorage` and leaves it valid forever. Six months later, an engineering team adds session replay or programmatic blog advertising under that same flag. Visitors who originally consented only to aggregate page-view analytics now have advertising or session-recording scripts firing in their browser under words they never saw.

We separate two distinct audit questions in browser storage:

| Stored Key | Example Value | Engineering Purpose |
| --- | --- | --- |
| `analytics_consent_purposes` | `count,measure` | Which switches the visitor holds on |
| `analytics_consent_words` | `4380434fa407...1c21f070` | SHA-256 digest of the exact banner or settings copy answered |
| `analytics_consent_scope` | `count:1:plausible;measure:2:ga4;record:1:clarity` | Purpose revision numbers and vendor IDs covered by that answer |
| `analytics_consent_at` | `2026-11-26T09:14:02.118Z` | ISO-8601 timestamp of the decision |

Fixing a typo in a label changes the SHA-256 digest (`analytics_consent_words`) computed through the browser's [Web Crypto `SubtleCrypto.digest` API](https://www.w3.org/TR/WebCryptoAPI/) so audit records show which phrasing was displayed, without nagging visitors who already made a valid choice. Adding a new data practice, such as introducing a consent-gated Google AdSense unit on long-form blog articles under the `measure` switch, increments `measure.revision` from `1` to `2`.

```typescript
export interface ScopeEntry {
  readonly revision: number;
  readonly vendors: readonly string[];
}

export function purposeRemainsAuthorized(
  stored: ScopeEntry | undefined,
  current: ScopeEntry,
): boolean {
  if (!stored) return false;
  if (stored.revision < current.revision) return false;
  return current.vendors.every((vendor) => stored.vendors.includes(vendor));
}
```

When a returning visitor arrives with `measure:1:ga4` in `localStorage` and the page now requires `measure:2:ga4`, `purposeRemainsAuthorized` returns `false`. The bootstrap withholds both Google Analytics and Google AdSense and re-presents the consent bar with the `measure` switch off until the visitor explicitly decides under the updated disclosure.

## Route-Scoped Third-Party Isolation

Even after a visitor clicks `Accept all`, third-party scripts do not belong on every surface of a domain. On `manic.agency`, the studio homepage, project case studies, process overview, team directory, contact form, and `/blog/synthetic` experiments carry zero advertising slots. Only long-form human-authored articles under `/blog/[category]/[slug]` (`650` words or more) mount the `BlogAdsenseUnit` component.

Keeping `adsbygoogle.js` out of the root layout and loading it dynamically inside the article component solves two problems at once:

- Prospective clients browsing agency pages never download advertising bundles or execute ad-slot layout observers.
- When a reader withdraws consent via the privacy switches or another open tab (`window.addEventListener('storage', ...)`), the article component unmounts the slot, cancels any in-flight script load before `adsbygoogle.push({})` executes, removes the script node, and expires first-party cookies (`_ga`, `_clck`, `_clsk`, `__gads`, `__gpi`, `__eoi`) across host and parent domain suffixes.

## Collapsing Unfilled Slots Without Breaking Width Measurement

Responsive ad tags measure the width of their `<ins class="adsbygoogle">` container when `adsbygoogle.push({})` runs. Hiding the outer `<aside>` with `display: none` prior to fill causes the ad script to read `offsetWidth === 0` and abort with a slot-sizing error. Conversely, reserving a `250 px` minimum height leaves an ugly blank frame whenever an ad blocker intercepts the network call or auction inventory goes unfilled.

We handle all three states explicitly:

1. **Waiting (consented, pre-fill):** `<aside>` renders as a full-width block with zero margin, zero padding, zero border, and the `Advertisement` label hidden (`display: none`). The inner `<ins>` reports real column width (`offsetWidth > 0`) while occupying `0 px` of vertical height.
2. **Filled (`data-ad-status="filled"`):** A `MutationObserver` watching `data-ad-status` transitions the container to its filled state, revealing hairline borders and a `14 px` `Advertisement` disclosure above the creative.
3. **Unfilled, blocked, or timed out:** Any non-`filled` `data-ad-status`, script `error` event, or a `10 s` timer triggered only after an `IntersectionObserver` (`rootMargin: '900px 0px'`) sees the slot near a visible tab locks the component into a terminal collapsed state (`display: none`).

## Proving Zero Leakage in Continuous Integration

Privacy claims in a policy page mean little unless a browser test fails the build the moment a stray request escapes. On every pull request, our Playwright suite serves the static `out/` directory locally with service workers blocked, intercepts vendor domains (`googletagmanager.com`, `clarity.ms`, `googlesyndication.com`, `doubleclick.net`, `eocampaign1.com`), and asserts zero outbound vendor requests across first visits, `Reject all`, `navigator.globalPrivacyControl === true`, `navigator.doNotTrack === '1'`, stale scope revisions, and non-article routes. Computing the expected SHA-256 disclosure hashes inside CI ensures banner copy, privacy policy disclosures, and runtime enforcement never drift apart.
