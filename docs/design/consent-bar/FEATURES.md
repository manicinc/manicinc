# Consent bar: what it does on manic.agency

The bar, the footer control and the privacy page's choices come from `@framerslab/analytics-consent` (0.0.9), drawn on the site's own colours and type (`src/app/styles/consent.css`). Every word comes from `src/lib/analytics/settings.ts`.

## Purposes

| Row | Service | Default | Always on |
| --- | --- | --- | --- |
| Strictly necessary | The site itself: theme, blog reading settings, the newsletter pop-up's state, the analytics choice (local storage, never sent) | On | Yes, in words, no switch |
| Count visits without cookies | Plausible (own tracker copy, shared instance) | On | No |
| Measure how the site is used, with cookies | Google Analytics 4 | Off | No |
| Record how pages are used | Microsoft Clarity, text masked | Off | No |

## States

- **No answer yet**: a bar fixed at the foot of every page, heading "Cookies and analytics", one sentence, three keys of one size and weight: Reject all, Choose, Accept all (44 px tall). Only the cookieless count runs. The page stays usable under it, and its height is kept free at the page's foot.
- **Choose**: the same bar grows in place to "Choose what runs": Strictly necessary as "Always on", then one switch per purpose (count on, the others off), then Save choices. Focus moves to the heading.
- **Answered**: no bar. Accept all, or a Save that turns measurement or recordings on, reloads the page so those services load.
- **Privacy signal** (Global Privacy Control or Do Not Track): no bar, nothing runs, the count included; the privacy page's choices say why.
- **Reopened**: "Analytics choices" in every footer is a plain link to `/privacy#analytics-choices`, where the same rows and Save choices stand. Turning a service off there stops it and clears its cookies on manic.agency.
- **Storage refused**: the choices say no answer can be kept on this device.
- **Answered in the earlier banner**: read once, before anything loads (`src/lib/analytics/legacy.ts`). "Essential only" carries as a refusal of everything: no count, no bar, "Your choice: nothing counted" in the footer. An earlier yes carries nothing, so the bar asks. Either way the earlier keys and the cookies set under them (`manic_*`, `_ga`, `_ga_<id>`, `_clck`, `_clsk`) are removed.
- **A message being written**: on the contact page, a yes while the form holds an unsent message keeps the answer without reloading the page; measurement and recordings start at the next page load.
- **Phone, scrolled**: the back-to-top and blog contents buttons rise above the bar while it shows, so nothing covers its keys.

The site has no accounts, so no answer is sent anywhere: it stays in this browser.

## What QA proves (tests/consent, in CI)

- The library's real-path suite: first visit (three keys, no vendor request, one count event), Reject all, Choose, Accept all, page views, the privacy signal, withdrawal from the footer control, the scope rule.
- Only one bar, and none of the earlier banners' buttons, keys or cookies.
- The footer control on every page, as a plain link, with the line saying what runs.
- The privacy page names each service, its role and its cookies, the signal and the footer control, and carries its effective day.
- No Google or Microsoft script tag in the served HTML; `data-clarity-mask="True"` on the body.
- The contact form sends with no answer and after Reject all (its endpoint answered in the test), and a message being written survives Accept all.
- A build with some analytics ids and not others is refused (the words' hashes are for the three purposes together).
- Nothing fixed covers the bar's keys at 390 px, scrolled, on a page and a post; the footer control is 44 px tall.
- An earlier banner's refusal carries and its keys and cookies go; an earlier yes carries nothing.
- The shipped tracker (`public/js/stats.js`) counts a first visit and sends nothing after Reject all (tests/consent/tracker.spec.ts).
- Pictures of the bar and Choose at 390 and 1440 px, light and dark.
