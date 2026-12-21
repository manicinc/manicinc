---
title: "Cross-Engine SQL Migrations Across SQLite and Postgres"
date: "2026-11-18"
author: "Johnny Dunn"
category: "tutorials"
tags: ["sqlite", "postgresql", "typescript", "database-migrations", "storage-adapter", "systems-engineering"]
excerpt: "How we run one TypeScript SQL migration and query layer across embedded SQLite and pooled PostgreSQL without ORM lock-in or dialect drift."
image: "/assets/projects/agentos/agentos-ecosystem.webp"
imageAlt: "Architecture diagram of modular runtime storage and service layers"
---

## Why One Storage Contract Matters Across Edge and Cloud

Across our TypeScript products, the same application code often runs in two very different deployment shapes. Self-hosted developer builds, desktop runners, and single-node edge deployments run against an embedded SQLite database on local NVMe storage. Multi-tenant web deployments run against pooled PostgreSQL instances with concurrent worker processes.

Maintaining separate repository classes or adopting a heavy object-relational mapper introduces its own failure modes. Generated queries obscure index usage, eager relation loaders hide round-trip amplification, and migration generators routinely emit dialect-specific DDL that breaks when replayed against the second engine. To keep raw SQL visibility without duplicating data-access logic, we standardized product persistence behind one narrow adapter layer (`@framers/sql-storage-adapter`) with explicit dialect rules for placeholders, schema migrations, transactions, and column types.

## Where SQLite and PostgreSQL Diverge in Practice

Standard `SELECT`, `INSERT`, `UPDATE`, and `DELETE` statements with `JOIN` clauses and common table expressions overlap well between modern SQLite (3.45+) and PostgreSQL (16+). The operational bugs appear at the boundaries: parameter binding syntax, write concurrency, schema alteration rules, and type coercion.

| Surface | Embedded SQLite (`better-sqlite3`) | Pooled PostgreSQL (`pg`) | Shared Adapter Rule |
| --- | --- | --- | --- |
| Parameter placeholders | Anonymous `?` or named `:key` | Positional `$1, $2, ... $n` | Compile `?` tokens once into `$1..$n` outside quoted literals |
| Write concurrency | Single writer; readers proceed concurrently in WAL mode | MVCC row-level locking across pooled connections | Enable `PRAGMA journal_mode = WAL` and `busy_timeout = 5000` on SQLite boot |
| Timestamps | Stored as `TEXT` (ISO-8601) or `INTEGER` (epoch ms) | Native `TIMESTAMPTZ` returned as `Date` objects by `node-pg` | Store UTC ISO-8601 text or integer epoch milliseconds consistently |
| Booleans | `INTEGER` (`0` or `1`) | Native `BOOLEAN` (`true` or `false`) | Bind `1`/`0` on SQLite, `true`/`false` on Postgres, normalize on read |
| `ALTER TABLE` limits | `ADD COLUMN`, `RENAME COLUMN`, `DROP COLUMN` ([SQLite ALTER TABLE](https://www.sqlite.org/lang_altertable.html)) | Full constraint, type, and default alterations | Additive column migrations or shadow-table swap when constraints change |
| Non-blocking indexes | Full table scan during `CREATE INDEX` | `CREATE INDEX CONCURRENTLY` outside transactions ([PostgreSQL CREATE INDEX](https://www.postgresql.org/docs/current/sql-createindex.html)) | Flag non-transactional migrations explicitly in the migration manifest |

Treating these six differences as first-class properties of the storage adapter eliminates ninety percent of cross-engine surprises before application code runs.

## Normalizing Placeholders Without Corrupting String Literals

A naive `sql.replace(/\?/g, ...)` rewrites question marks inside single-quoted string constants, JSON path operators (`?` and `?|`), or SQL comments, opening subtle data corruption bugs. Instead, our query compiler scans SQL tokens in one linear pass, skipping single-quoted literals (`'...'` with `''` escapes), double-quoted identifiers, line comments (`--`), and block comments (`/* ... */`), rewriting only bare `?` bind tokens when targeting PostgreSQL.

```typescript
export type SqlDialect = 'sqlite' | 'postgres';

export interface CompiledQuery {
  readonly text: string;
  readonly values: readonly unknown[];
}

export function compileParameterizedSql(
  sql: string,
  params: readonly unknown[],
  dialect: SqlDialect,
): CompiledQuery {
  const normalizedValues = params.map((value) => {
    if (typeof value === 'boolean' && dialect === 'sqlite') {
      return value ? 1 : 0;
    }
    if (value instanceof Date) {
      return value.toISOString();
    }
    return value;
  });

  if (dialect === 'sqlite') {
    return { text: sql, values: normalizedValues };
  }

  let out = '';
  let index = 0;
  let paramPosition = 0;

  while (index < sql.length) {
    const ch = sql[index];
    const next = sql[index + 1];

    if (ch === "'" || ch === '"') {
      const quote = ch;
      out += ch;
      index += 1;
      while (index < sql.length) {
        const cur = sql[index];
        out += cur;
        index += 1;
        if (cur === quote) {
          if (sql[index] === quote) {
            out += sql[index];
            index += 1;
          } else {
            break;
          }
        }
      }
      continue;
    }

    if (ch === '-' && next === '-') {
      const newline = sql.indexOf('\n', index);
      if (newline === -1) {
        out += sql.slice(index);
        break;
      }
      out += sql.slice(index, newline + 1);
      index = newline + 1;
      continue;
    }

    if (ch === '?') {
      paramPosition += 1;
      out += `$${paramPosition}`;
      index += 1;
      continue;
    }

    out += ch;
    index += 1;
  }

  if (paramPosition !== normalizedValues.length) {
    throw new Error(
      `SQL parameter count mismatch: query has ${paramPosition} placeholders for ${normalizedValues.length} values`,
    );
  }

  return { text: out, values: normalizedValues };
}
```

Checking `paramPosition !== normalizedValues.length` at compile time turns silent misaligned binds into immediate deterministic errors during CI integration suites.

## Idempotent Migration Ledgers and Checksum Verification

Schema drift usually enters a codebase when someone edits an already-merged migration file to add a column they forgot during feature development. Fresh test environments pick up the edited file, while production databases skip it because its migration ID already sits in the ledger table.

To prevent silent schema divergence, our migration runner computes a SHA-256 hex digest over each migration's canonical SQL payload and stores that digest alongside the migration identifier and execution timestamp in `_schema_migrations`.

```typescript
import { createHash } from 'node:crypto';

export interface MigrationStep {
  readonly id: string;
  readonly transactional?: boolean;
  readonly upSqlite: string;
  readonly upPostgres: string;
}

export function migrationChecksum(step: MigrationStep, dialect: SqlDialect): string {
  const payload = dialect === 'sqlite' ? step.upSqlite : step.upPostgres;
  return createHash('sha256').update(payload.trim(), 'utf8').digest('hex');
}
```

When a process boots, the runner acquires a migration lock (`pg_advisory_lock` on PostgreSQL; an `IMMEDIATE` transaction on SQLite) and compares every applied row in `_schema_migrations` against the compiled manifest:

1. If an applied migration ID is missing from the binary, startup halts instead of running newer code against an unknown schema state.
2. If an applied migration's stored SHA-256 checksum differs from the file in the build, startup halts with the exact migration ID so the change is moved into a new forward migration.
3. Unapplied migrations run in lexical order. Standard steps execute inside a `BEGIN` / `COMMIT` block; steps marked `transactional: false` (such as PostgreSQL `CREATE INDEX CONCURRENTLY` or SQLite shadow-table rebuilds that toggle `PRAGMA foreign_keys = OFF`) execute outside an explicit transaction and verify `PRAGMA foreign_key_check` before recording completion.

## Connection Pragmas and Upsert Parity

Embedded SQLite defaults prioritize backwards compatibility over server throughput. Out of the box, SQLite uses a rollback journal, disables foreign-key enforcement (`PRAGMA foreign_keys = OFF`), and returns `SQLITE_BUSY` immediately under concurrent writes ([SQLite Write-Ahead Logging](https://www.sqlite.org/wal.html)). Every SQLite connection opened through our adapter applies four initialization pragmas before executing user queries:

```sql
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;
```

For conflict handling, both SQLite (since 3.24.0) and PostgreSQL (since 9.5) support standard `INSERT INTO ... ON CONFLICT (column) DO UPDATE SET ... RETURNING *` syntax. Relying on `ON CONFLICT` with explicit conflict target columns avoids SQLite-only `INSERT OR REPLACE` (which deletes and re-inserts the row, firing `ON DELETE CASCADE` triggers unexpectedly) and keeps upsert behavior identical across both engines.

## Testing Both Engines on Every Pull Request

An abstraction over two SQL engines only holds if every pull request exercises both engines against the same integration suite. In CI, our storage test matrix runs each repository contract test twice: once against an on-disk SQLite file in a temporary runner directory (catching WAL locking and `PRAGMA foreign_keys` violations that `:memory:` databases can miss across connections) and once against a clean PostgreSQL service container. Keeping queries in explicit SQL behind one thin parameter and migration contract gives us predictable query plans on Postgres and zero-dependency single-file portability on SQLite.
