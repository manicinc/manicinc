// src/app/about/page.tsx
import BreadcrumbSchema from '@/components/SEO/BreadcrumbSchema';
import InPageNav from '@/components/InPageNav';
import type { Metadata } from 'next';
import Link from 'next/link';
import { company, companyCityLine } from '@/lib/company';
import { pageMetadata } from '@/lib/pageMetadata';

export const metadata: Metadata = pageMetadata({
  path: '/about',
  title: 'About',
  description:
    'About Manic Agency LLC: our software engineering and design studio across Henderson, NV and Los Angeles, CA, our leadership team, and how we build.',
});

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-bg-primary">
      <BreadcrumbSchema
        items={[
          { name: 'Home', url: '/' },
          { name: 'About', url: '/about' },
        ]}
      />

      <section className="relative py-20 overflow-hidden border-b border-border">
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-text-primary mb-4">
            About Manic Agency
          </h1>
          <p className="text-lg text-text-secondary max-w-2xl mx-auto">
            An independent software engineering, artificial intelligence, and product design studio building durable
            systems and publishing empirical technical research.
          </p>
        </div>
      </section>

      <InPageNav
        label="About sections"
        items={[
          { href: '#studio', label: 'Studio' },
          { href: '#what-we-build', label: 'What We Build' },
          { href: '#leadership', label: 'Leadership' },
          { href: '#locations', label: 'Locations & Contact' },
        ]}
      />

      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="privacy-content space-y-12 text-text-primary leading-relaxed">
          <section id="studio" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-display font-semibold text-text-primary">Who We Are</h2>
            <p>
              {company.legalName} is an independent software engineering and product design studio registered in
              Henderson, Nevada, with engineering and creative operations collaborating across Henderson, NV and Los
              Angeles, CA (plus Melbourne, Australia). We partner with technical founders and organizations to ship
              production AI systems, full-stack web applications, developer tools, and open-source infrastructure, while
              building and operating our own commercial software products.
            </p>
            <p>
              Alongside client and product engineering, we publish original systems research, architecture benchmarks,
              and implementation tutorials on{' '}
              <Link href="/blog" className="text-accent-sage hover:text-accent-secondary underline">
                The Looking Glass
              </Link>
              . Our engineering write-ups follow our public{' '}
              <Link href="/editorial-policy" className="text-accent-sage hover:text-accent-secondary underline">
                Editorial Policy
              </Link>
              : Named engineers write and review every technical article, verify external facts at primary sources, and
              validate code listings and metadata in continuous integration before publication.
            </p>
          </section>

          <section id="what-we-build" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-display font-semibold text-text-primary">What We Build</h2>
            <p>
              Our work spans four connected disciplines across our{' '}
              <Link href="/projects" className="text-accent-sage hover:text-accent-secondary underline">
                selected projects
              </Link>{' '}
              and{' '}
              <Link href="/open-source" className="text-accent-sage hover:text-accent-secondary underline">
                open-source packages
              </Link>
              :
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="bg-bg-secondary rounded-xl p-6 border border-border space-y-2">
                <h3 className="font-semibold text-text-primary">Autonomous AI Runtimes &amp; Pipelines</h3>
                <p>
                  Persistent multi-agent workflows built on an open-source AgentOS runtime we contribute to (
                  <code>@framers/agentos</code>), schema-validated structured outputs, multi-provider retrieval and
                  neural reranking pipelines, and real-time voice and media orchestration.
                </p>
              </div>
              <div className="bg-bg-secondary rounded-xl p-6 border border-border space-y-2">
                <h3 className="font-semibold text-text-primary">Data Terminals &amp; Storage Systems</h3>
                <p>
                  High-frequency market and research terminals, cross-engine SQL storage adapters running across SQLite
                  and PostgreSQL, and 24/7 data ingestion and valuation pipelines.
                </p>
              </div>
              <div className="bg-bg-secondary rounded-xl p-6 border border-border space-y-2">
                <h3 className="font-semibold text-text-primary">Interface Architecture &amp; Design Systems</h3>
                <p>
                  Accessible, high-contrast web interfaces built to WCAG 2.2 AA standards, zero-layout-shift live
                  dashboards, and distinctive product brand systems.
                </p>
              </div>
              <div className="bg-bg-secondary rounded-xl p-6 border border-border space-y-2">
                <h3 className="font-semibold text-text-primary">Privacy &amp; Deterministic Operations</h3>
                <p>
                  Consent-gated analytics and Global Privacy Control (<code>Sec-GPC: 1</code>) tooling, immutable
                  SHA-pinned release automation, and automated browser QA harnesses.
                </p>
              </div>
            </div>
            <p>
              You can read how we scope, prototype, test, and ship client and internal systems on our{' '}
              <Link href="/process" className="text-accent-sage hover:text-accent-secondary underline">
                Process
              </Link>{' '}
              and{' '}
              <Link href="/mission" className="text-accent-sage hover:text-accent-secondary underline">
                Mission
              </Link>{' '}
              pages.
            </p>
            <p>
              Across every engagement and internal product launch, we reuse a tested TypeScript and Node architecture so
              clients inherit hardened infrastructure instead of one-off prototypes. Data persistence runs through
              explicit parameterized SQL migrations on SQLite and PostgreSQL; authentication runs on self-hosted
              open-source standards without third-party identity vendor lock-in; structured telemetry uses typed JSON
              loggers with secret redaction; and user interfaces undergo automated mobile and desktop browser checks for
              typography legibility, keyboard navigation, dark and light theme contrast, and layout stability before
              every release.
            </p>
            <p>
              Commercial products and open-source tools built and maintained by {company.legalName} include{' '}
              <code>DomainHQ</code> (aftermarket domain valuation and live auction intelligence),{' '}
              <code>Term Social</code> (real-time multi-vertical research and broadcast terminals),{' '}
              <code>AIWars.TV</code> and <code>AIWars.News</code> (24/7 3D AI broadcast television and adversarial
              research dossiers), <code>MagicLogger</code> (universal structured logging), and <code>PortaPack</code>{' '}
              (single-file portable HTML bundling). Our engineers also contribute upstream to Framers Lab open-source
              packages including <code>@framers/agentos</code> (an open-source AgentOS runtime we contribute to for
              persistent multi-agent orchestration and structured generation) and{' '}
              <code>@framers/sql-storage-adapter</code> (cross-engine SQL persistence). Lessons from operating these
              systems in production directly inform our client architecture work and the engineering research we publish
              on our blog.
            </p>
          </section>

          <section id="leadership" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-display font-semibold text-text-primary">Leadership and Engineering Team</h2>
            <p>
              Every project and publication at {company.legalName} is led directly by the engineers and designers doing
              the build work. Visit our{' '}
              <Link href="/team" className="text-accent-sage hover:text-accent-secondary underline">
                Team directory
              </Link>{' '}
              for full profiles:
            </p>
            <div className="bg-bg-secondary rounded-xl p-6 border border-border space-y-4">
              <div>
                <h3 className="font-semibold text-text-primary">Johnny Dunn — Lead Engineering &amp; Co-founder</h3>
                <p>
                  Full-stack systems architect specializing in natural language processing, distributed data pipelines,
                  machine learning evaluation, and TypeScript/Node infrastructure. Previously engineered systems at eBay
                  and blockchain infrastructure at Tilting Point.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-text-primary">Nathan Franc — Lead Design &amp; Co-founder</h3>
                <p>
                  Multidisciplinary Design Principal leading product UI/UX, design systems, typography, and brand
                  identity across web and AI-native interfaces.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-text-primary">Victor Evogor — Software Engineer</h3>
                <p>
                  Full-stack and decentralized-protocol engineer building autonomous agent integrations, smart-contract
                  tooling, and production web services.
                </p>
              </div>
            </div>
          </section>

          <section id="locations" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-display font-semibold text-text-primary">
              Corporate Headquarters, Studio Presence, and Contact
            </h2>
            <p>
              {company.legalName} maintains its registered corporate office in Henderson, Nevada, while our engineering
              and creative collaborators operate remote-first across Henderson, NV, Los Angeles, CA, and Melbourne, AU.
            </p>
            <div className="bg-bg-secondary rounded-xl p-6 border border-border space-y-2">
              <p className="font-semibold text-text-primary">{company.legalName}</p>
              <p>
                Registered Office: {company.street}, {companyCityLine}, {company.countryName}
              </p>
              <p>Engineering &amp; Creative Collaboration: Henderson, NV &amp; Los Angeles, CA</p>
              <p>
                Email:{' '}
                <a href={`mailto:${company.email}`} className="text-accent-sage hover:text-accent-secondary underline">
                  {company.email}
                </a>
              </p>
              <p>
                Telephone:{' '}
                <a href={`tel:${company.phoneE164}`} className="text-accent-sage hover:text-accent-secondary underline">
                  {company.phone}
                </a>
              </p>
            </div>
            <p>
              For project inquiries, technical questions, or editorial feedback, reach us through our{' '}
              <Link href="/contact" className="text-accent-sage hover:text-accent-secondary underline">
                Contact page
              </Link>{' '}
              or email{' '}
              <a href={`mailto:${company.email}`} className="text-accent-sage hover:text-accent-secondary underline">
                {company.email}
              </a>
              . Review our{' '}
              <Link href="/editorial-policy" className="text-accent-sage hover:text-accent-secondary underline">
                Editorial Policy
              </Link>
              ,{' '}
              <Link href="/privacy" className="text-accent-sage hover:text-accent-secondary underline">
                Privacy Policy
              </Link>
              , and{' '}
              <Link href="/terms" className="text-accent-sage hover:text-accent-secondary underline">
                Terms of Service
              </Link>{' '}
              for our publishing, data protection, and legal standards.
            </p>
          </section>
        </div>
      </article>
    </div>
  );
}
