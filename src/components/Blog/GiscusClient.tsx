// src/components/Blog/GiscusClient.tsx
'use client';

import React from 'react';
import Link from 'next/link';
import { Github, Mail } from 'lucide-react';
import { company } from '@/lib/company';

export default function GiscusComments() {
    return (
        <div className="giscus-container mt-6 rounded-xl border border-border bg-bg-secondary/70 p-6">
            <p className="text-base leading-relaxed text-text-secondary mb-4">
                Have a technical question, benchmark note, or erratum on this article? Open an issue on GitHub or write directly to our engineering team.
            </p>
            <div className="flex flex-wrap items-center gap-3">
                <a
                    href="https://github.com/manicinc/manicinc/issues"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-md border border-border bg-bg-tertiary px-4 py-2.5 text-sm font-semibold text-text-primary transition-colors hover:border-accent-primary"
                >
                    <Github size={16} aria-hidden="true" />
                    <span>Discuss on GitHub</span>
                </a>
                <a
                    href={`mailto:${company.email}`}
                    className="inline-flex items-center gap-2 rounded-md border border-border bg-bg-tertiary px-4 py-2.5 text-sm font-semibold text-text-primary transition-colors hover:border-accent-highlight"
                >
                    <Mail size={16} aria-hidden="true" />
                    <span>{company.email}</span>
                </a>
                <Link
                    href="/editorial-policy"
                    className="inline-flex items-center px-2 py-2 text-sm font-medium text-text-secondary underline hover:text-text-primary"
                >
                    Editorial Policy
                </Link>
            </div>
        </div>
    );
}