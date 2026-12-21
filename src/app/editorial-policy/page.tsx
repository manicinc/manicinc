// src/app/editorial-policy/page.tsx
import InPageNav from '@/components/InPageNav';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BLOG_ADSENSE_CLIENT, BLOG_ADSENSE_MIN_WORDS } from '@/lib/analytics/settings';
import { company } from '@/lib/company';
import { pageMetadata } from '@/lib/pageMetadata';

export const metadata: Metadata = pageMetadata({
  path: '/editorial-policy',
  title: 'Editorial Policy',
  description:
    'How Manic Agency researches, writes, verifies and updates technical articles: human engineering review, primary sources, AI disclosure and corrections.',
});

export default function EditorialPolicyPage() {
  const effectiveDate = '21 December 2026';

  return (
    <div className="min-h-screen bg-bg-primary">
      <section className="relative py-20 overflow-hidden border-b border-border">
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-text-primary mb-4">
            Editorial Policy
          </h1>
          <p className="text-lg text-text-secondary max-w-2xl mx-auto">
            How our engineers research, write, review, cite and maintain technical articles and systems studies on
            manic.agency.
          </p>
          <div className="flex items-center justify-center gap-6 mt-6 text-sm text-text-muted">
            <span>{`Effective ${effectiveDate}`}</span>
            <span>{company.legalName}</span>
          </div>
        </div>
      </section>

      <InPageNav
        label="Editorial policy sections"
        items={[
          { href: '#scope', label: 'Scope' },
          { href: '#authorship', label: 'Authorship' },
          { href: '#verification', label: 'Primary Sources' },
          { href: '#ai-disclosure', label: 'AI & Synthetic' },
          { href: '#independence', label: 'Ad Independence' },
          { href: '#corrections', label: 'Corrections' },
        ]}
      />

      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="privacy-content space-y-12 text-text-secondary leading-relaxed">
          <section id="scope" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-display font-semibold text-text-primary">
              1. Editorial Scope and Purpose
            </h2>
            <p>
              {company.legalName} operates{' '}
              <Link href="/" className="text-accent-sage hover:text-accent-secondary underline">
                manic.agency
              </Link>{' '}
              as both our software engineering studio showcase and our technical publication,{' '}
              <Link href="/blog" className="text-accent-sage hover:text-accent-secondary underline">
                The Looking Glass
              </Link>
              . We publish original systems engineering tutorials, empirical research briefs, architectural
              post-mortems, and human-computer interaction essays drawn directly from production software we design,
              deploy, and maintain across our open-source and commercial stack.
            </p>
            <p>
              Every technical article we publish exists to document concrete engineering work: storage adapters running
              across embedded SQLite and pooled PostgreSQL, browser privacy and consent enforcement, schema-validated
              language model runtimes, multi-provider information retrieval pipelines, deterministic continuous
              integration workflows, and low-latency user interfaces. We do not publish syndicated wire copy, paid guest
              posts, affiliate roundups, or unreviewed content farms.
            </p>
          </section>

          <section id="authorship" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-display font-semibold text-text-primary">
              2. Human Engineering Authorship and Peer Review
            </h2>
            <p>
              All non-synthetic articles under <code>/blog/research</code>, <code>/blog/tutorials</code>, and{' '}
              <code>/blog/thinkpieces</code> are authored, reviewed, and signed off by named members of the{' '}
              <Link href="/team" className="text-accent-sage hover:text-accent-secondary underline">
                Manic Agency engineering and design team
              </Link>
              :
            </p>
            <div className="bg-bg-secondary rounded-xl p-6 border border-border space-y-3">
              <div>
                <h3 className="font-semibold text-text-primary">Johnny Dunn — Lead Engineering &amp; Co-founder</h3>
                <p>
                  Full-stack systems architect responsible for distributed data pipelines, natural language and agent
                  runtimes, database storage layers, and technical research benchmarks. Reviews architecture claims,
                  reproducible code listings, and quantitative benchmarks prior to publication.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-text-primary">Nathan Franc — Lead Design &amp; Co-founder</h3>
                <p>
                  Design Principal overseeing interface architecture, visual hierarchy, accessibility compliance (WCAG
                  2.2 AA contrast and typography), and interaction design studies.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-text-primary">Victor Evogor — Software Engineer</h3>
                <p>
                  Full-stack and protocol engineer reviewing autonomous runtime integrations, cryptographic state
                  verification, and deployment reliability.
                </p>
              </div>
            </div>
            <p>
              Each published engineering article carries a named human author in both its visible byline and its
              structured <code>Article</code> JSON-LD metadata (<code>@type: &quot;Person&quot;</code>). Before an
              article merges to our <code>master</code> branch, its code samples, configuration blocks, and structural
              metadata pass automated static-export, schema, and browser accessibility checks in continuous integration.
            </p>
          </section>

          <section id="verification" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-display font-semibold text-text-primary">
              3. Primary-Source Verification and Citation Standards
            </h2>
            <p>
              We verify external facts at their primary source before citing them. When an article references a protocol
              specification, browser standard, statutory requirement, academic result, vendor pricing tier, or API
              contract, we link directly to the authoritative document — such as W3C and IETF specifications, ACM or
              arXiv papers, statutory texts, or official vendor documentation — rather than secondary blog summaries.
            </p>
            <p>
              Internal benchmarks and operational numbers come from instrumented runs on our own repositories and
              production telemetry. When we compare database dialects, search rerankers, or rendering pipelines, we
              state the workload assumptions, failure modes, and trade-offs alongside the result so another engineer can
              evaluate where the pattern applies and where it breaks down. If an outside figure cannot be verified at a
              primary source at publication time, we omit the claim or label it explicitly as unverified rather than
              presenting an estimate as fact.
            </p>
            <div className="bg-bg-secondary rounded-xl p-6 border border-border space-y-2">
              <h3 className="font-semibold text-text-primary">Pre-Publication Verification Checklist</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>
                  <strong>Protocol and regulatory claims:</strong> linked to the primary RFC, W3C recommendation,
                  statutory section, or official agency guidance with the retrieval date checked.
                </li>
                <li>
                  <strong>Code listings and SQL migrations:</strong> derived from shipping modules in our repositories
                  and checked for syntax, typing, and dialect parity across target runtimes.
                </li>
                <li>
                  <strong>Quantitative figures and latency measurements:</strong> accompanied by the hardware tier,
                  dataset size, or production window from which they were recorded.
                </li>
                <li>
                  <strong>Metadata and structured data:</strong> validated in continuous integration for canonical URLs,
                  unique descriptions, named human authorship, and accessible contrast.
                </li>
              </ul>
            </div>
          </section>

          <section id="ai-disclosure" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-display font-semibold text-text-primary">
              4. AI-Assistance and Synthetic Category Disclosure
            </h2>
            <p>
              Because we build language-model runtimes and developer tooling, we draw a strict boundary between
              human-authored engineering publications and autonomous persona experiments:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>Engineering, Research, Tutorials, and Thinkpieces:</strong> Human engineers choose the thesis,
                build and measure the underlying software, write or verify every line of prose and code, and check every
                primary-source citation. Automated tools may assist with grammar linting, citation link verification,
                table formatting, or code snippet checking, never as an unreviewed substitute for first-hand engineering
                judgement.
              </li>
              <li>
                <strong>
                  The <code>/blog/synthetic</code> Category:
                </strong>{' '}
                Articles filed under <code>/blog/synthetic/*</code> are explicitly attributed to{' '}
                <code>Manic Agents</code> and explore speculative machine-persona writing. They are segregated in their
                own URL namespace, never attributed to a human person in <code>Article</code> schema, and excluded from
                advertising placements.
              </li>
            </ul>
          </section>

          <section id="independence" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-display font-semibold text-text-primary">
              5. Advertising Independence and Reader Privacy Boundaries
            </h2>
            <p>
              Editorial decisions on manic.agency are independent of advertising. Our studio showcase, service pages,
              project case studies, process documentation, team directory, contact page, blog index, and legal pages are
              100% ad-free.
            </p>
            <p>
              On long-form non-synthetic blog articles ({BLOG_ADSENSE_MIN_WORDS} words or more under{' '}
              <code>/blog/&lt;category&gt;/&lt;slug&gt;</code>, excluding <code>/blog/synthetic/*</code>), we render at
              most one clearly labeled <code>Advertisement</code> unit served by Google AdSense (
              <code>{BLOG_ADSENSE_CLIENT}</code>) below the article body. In accordance with our{' '}
              <Link href="/privacy#cookies" className="text-accent-sage hover:text-accent-secondary underline">
                Privacy Policy
              </Link>
              , the AdSense script never loads before a reader grants affirmative cookie consent, never loads after
              Reject all, never loads when a browser transmits Global Privacy Control (<code>Sec-GPC: 1</code>) or Do
              Not Track, and collapses completely when unfilled so readers never encounter empty ad frames. Advertisers
              and ad networks have zero input into what we research, which tools we recommend, or how we report
              benchmarks.
            </p>
          </section>

          <section id="corrections" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-display font-semibold text-text-primary">
              6. Corrections, Updates, and Contact
            </h2>
            <p>
              Software standards, APIs, and dependencies evolve. When we revise an article to reflect new library
              versions, updated benchmarks, or reader feedback, we update the article&apos;s{' '}
              <code>lastModified</code> metadata so readers and search indexes see when the text last changed. When we
              correct a substantive factual error or defective code listing, we fix the text in place and note the
              correction clearly rather than silently deleting history.
            </p>
            <p>
              To report a technical inaccuracy, broken citation, security issue, or correction request on any article,
              email our editorial and engineering team at{' '}
              <a href="mailto:team@manic.agency" className="text-accent-sage hover:text-accent-secondary underline">
                team@manic.agency
              </a>{' '}
              or open an issue on{' '}
              <a
                href="https://github.com/manicinc/manicinc"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent-sage hover:text-accent-secondary underline"
              >
                github.com/manicinc/manicinc
              </a>
              . Every report is reviewed by an engineer on the team.
            </p>
          </section>
        </div>
      </article>
    </div>
  );
}
