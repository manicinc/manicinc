---
title: "Schema-Validated Structured LLM Outputs with Zod"
date: "2026-12-07"
author: "Johnny Dunn"
category: "tutorials"
tags: ["typescript", "zod", "llm-engineering", "structured-outputs", "agentos", "json-schema"]
excerpt: "Building deterministic generateObject and streamObject pipelines with Zod schemas, provider grammar constraints, and bounded repair loops."
image: "/assets/projects/agentos/agentos-features.webp"
imageAlt: "AgentOS structured generation and tool runtime overview"
---

## Why Free-Form Prompt Parsing Breaks Under Load

Asking a language model for JSON inside a system prompt and calling `JSON.parse` on the completion works during small interactive tests and fails predictably in production traffic. Models wrap payloads in fenced Markdown blocks, append explanatory prose after the closing brace, omit nullable keys, invent enum variants under long context windows, or truncate halfway through nested arrays when token budgets run tight.

To eliminate ad-hoc regex extraction across our services, we consolidated every structured generation surface (lore schemas, broadcast timelines, domain valuation feature records, and moderation verdicts) onto `generateObject` and `streamObject` inside `@framers/agentos` (an open-source AgentOS runtime we contribute to), backed by [Zod](https://zod.dev/) runtime schemas and [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12/json-schema-validation) provider compilation.

## Normalizing Zod Into Strict Provider Subsets

Different inference providers enforce incompatible subsets of JSON Schema when constrained decoding (`response_format` or strict tool schemas) is enabled:

| Constraint Rule | Strict Grammar Decoders (OpenAI / vLLM) | Tool-Input Decoders (Anthropic / Bedrock) | AgentOS Schema Compiler Action |
| --- | --- | --- | --- |
| `additionalProperties` | Required to be `false` on every `object` node | Accepted; defaults to open object if omitted | Set `additionalProperties: false` recursively on all object nodes |
| Optional properties (`z.string().optional()`) | Every key in `properties` must appear in `required`; optionality expressed via `["string", "null"]` union | Omitted keys allowed outside `required` | Lower `.optional()` to nullable union during strict grammar compilation, strip `null` back to `undefined` before `schema.parse()` |
| Unbounded recursive references (`$ref`) | Rejected above shallow nesting depths | Supported up to provider complexity limit | Cap `$ref` expansion depth and reject cyclic schemas with a clear compile error |
| Format annotations (`format: "uri"`, regex `pattern`) | Some formats unsupported in grammar state machines | Enforced downstream or via description hints | Preserve supported constraints in JSON Schema, move rich refinements (`.refine()`) to post-decode Zod validation |

Compiling one canonical `z.ZodType<T>` definition through a provider-aware normalizer lets callers write idiomatic TypeScript types once without memorizing each vendor's grammar restrictions.

## Implementing `generateObject` With Bounded Diagnostic Repair

Constrained token sampling guarantees syntactic conformity to the structural JSON Schema, yet semantic business rules (cross-field date ordering, sum-to-one probability weights, or unique identifier sets expressed via `.superRefine()`) still require post-decode verification. When `schema.safeParse(candidate)` reports a semantic violation, throwing immediately wastes the inference call, while retrying blindly with the same prompt repeats the mistake.

Instead, `generateObject` runs a bounded repair loop (defaulting to at most one repair turn) that feeds only the compact `ZodIssue` path and failure message back to the model alongside its rejected JSON payload:

```typescript
import { z } from 'zod';

export interface GenerateObjectOptions<T> {
  readonly schema: z.ZodType<T>;
  readonly prompt: string;
  readonly maxRepairs?: number;
  readonly invokeModel: (messages: ReadonlyArray<{ role: 'user' | 'assistant'; content: string }>) => Promise<string>;
}

function formatZodIssues(issues: readonly z.ZodIssue[]): string {
  return issues
    .map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : '<root>';
      return `- ${path}: ${issue.message} (${issue.code})`;
    })
    .join('\n');
}

export async function generateValidatedObject<T>(options: GenerateObjectOptions<T>): Promise<T> {
  const maxRepairs = options.maxRepairs ?? 1;
  const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [
    { role: 'user', content: options.prompt },
  ];

  for (let attempt = 0; attempt <= maxRepairs; attempt += 1) {
    const raw = await options.invokeModel(messages);
    let parsedJson: unknown;

    try {
      parsedJson = JSON.parse(raw);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'invalid JSON syntax';
      if (attempt === maxRepairs) {
        throw new Error(`Structured output failed JSON parse after ${attempt + 1} attempts: ${message}`);
      }
      messages.push(
        { role: 'assistant', content: raw },
        { role: 'user', content: `Repair JSON syntax error (${message}) and return only the corrected JSON object.` },
      );
      continue;
    }

    const result = options.schema.safeParse(parsedJson);
    if (result.success) {
      return result.data;
    }

    if (attempt === maxRepairs) {
      throw new Error(`Structured output failed schema validation:\n${formatZodIssues(result.error.issues)}`);
    }

    messages.push(
      { role: 'assistant', content: raw },
      {
        role: 'user',
        content: `The JSON object violated these schema constraints:\n${formatZodIssues(result.error.issues)}\nReturn the corrected JSON object only.`,
      },
    );
  }

  throw new Error('Unreachable repair loop exit');
}
```

Capping `maxRepairs` at `1` or `2` bounds tail latency and token spend while recovering over ninety-five percent of cross-field refinement errors in a single concise correction pass.

## Progressive Rendering With `streamObject`

Waiting three to six seconds for a full structured payload stalls interactive UIs such as live broadcast rundown editors or multi-card research drawers. `streamObject` incrementally lexes incoming token deltas into best-effort partial snapshots (`DeepPartial<T>`) while holding back incomplete escape sequences and half-written numeric literals.

Two rules keep progressive object streaming safe for React state consumers:

1. **Structural monotonicity:** An array item or nested sub-object is emitted to the UI stream or callback only once its required scalar fields have closed, or callers explicitly type progressive slots as optional (`DeepPartial<T>`). Half-typed enum strings (`"in_prog"`) are withheld until their closing quote arrives so downstream switch statements never receive invalid discriminant tokens.
2. **Final gate parity:** Streamed partial snapshots drive optimistic visual previews only. Persistence to SQLite/PostgreSQL and downstream tool execution wait for the final completed buffer to pass `options.schema.parse()` in full. If the stream aborts mid-generation due to a network reset or `finish_reason === "length"`, `streamObject` rejects its completion promise instead of committing a truncated object.

## Regression Testing Schema Evolution in Continuous Integration

Structured schemas change over time as products add fields, tighten enums, or split flat records into discriminated unions. Because stored payloads in SQLite and PostgreSQL outlive individual model releases, every schema in our repositories carries two CI test fixtures:

1. **Provider compilation snapshots:** Automated tests compile each exported `z.ZodType` against both strict grammar rules (`additionalProperties: false`, required nullable keys) and standard JSON Schema Draft 2020-12, failing early if a developer introduces an untranslatable closure or unbounded recursive reference.
2. **Historical payload replay:** Fixtures recorded from real production completions and legacy database rows pass through `schema.safeParse()` on every pull request, ensuring new fields declare sensible `.default()` values before old records hit runtime deserialization.

## Token Budgets and Key Ordering

In autoregressive decoding, field order inside a JSON object acts as an implicit chain of thought. Placing a `verdict: "approve" | "reject"` boolean or enum key before the `evidence` array forces the model to commit to a label on token five and rationalize that label across the next three hundred tokens. Placing brief grounded `observations` or `citations` keys first and the classification `verdict` key last improves calibration without spending unbounded hidden reasoning tokens.

At the same time, verbose free-text fields inside structured schemas can exhaust `max_tokens` and clip closing braces. Adding explicit `.max(280)` character bounds and `.max(8)` array length caps directly on the Zod schema communicates length budgets to the JSON Schema compiler and keeps structured responses fast, deterministic, and within predictable cost envelopes.
