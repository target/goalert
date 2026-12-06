# Architecture Decision Records

Decisions are recorded here as MADR documents, using
[template.md](template.md). The index exists because five ADRs with no index is
five ADRs nobody finds — ISO/IEC/IEEE 42020 7.4.4 k) treats the decisions about
an architecture as work products to be managed, and 7.3 asks that they be kept
in a repository that enables auditing and reuse.

Add a row when you add a file. Do not renumber: the number is the reference.

## Index

| | Decision | Status | Date | Affects |
| --- | --- | --- | --- | --- |
| [000001](000001-migrate-to-typescript.md) | Migrate from JavaScript to TypeScript | accepted | 2022 | `web/src/app` |
| [000002](000002-implement-sqlc-for-database-queries.md) | Adopt `sqlc` for database queries | accepted | 2023 | `gadb`, `txn` |
| [000003](000003-integrate-playwright-testing.md) | Migrate from Cypress to Playwright | accepted | 2024 | `web/src/cypress`, `playwright.config.ts` |
| [000004](000004-adopt-urql-for-graphql-over-apollo.md) | Use URQL rather than Apollo for GraphQL | accepted | 2023 | `web/src/app` |
| [000005](000005-api-key-architecture.md) | API key architecture for system integrations | accepted | 2023-07-20 | `apikey`, `integrationkey`, `keyring`, `permission` |

## Status

Follow the template: `draft`, `proposed`, `accepted`, `deprecated`,
`rejected`, or `superseded by [xxx](yyyymmdd-xxx.md)`. Capitalisation does not
matter, but *the status line must be present* — an ADR with no status cannot be
told from an accepted one, which is the whole reason to keep them.

Write the status in lowercase to match the template and three of the five
existing records.

## Writing one

1. Copy `template.md` to `NNNNNN-short-title.md`, zero-padded to six digits.
2. Fill in **Context and Problem Statement** as a question a reader could
   answer, and **Decision Drivers** — the forces, not the options.
3. List every option considered, including the one you did not pick, with its
   pros and cons. An ADR with one option records a preference, not a decision.
4. State **Acceptance Criteria** and the Technical Story, as the template asks.
5. Add the row above, and link the ADR from the view it changes — see
   [../architecture/traceability.md](../architecture/traceability.md).

Superseding is a new file, not an edit: mark the old one
`superseded by [000006](000006-….md)` and leave its reasoning readable.

## What belongs here, and what does not

An ADR is for a decision a later contributor would otherwise re-litigate.
Cross-cutting choices that shape every view — layering, the storage model, the
phased feature process — belong in [../architecture/](README.md) instead, and
are cited from here rather than duplicated.

Two candidates are worth writing when someone next touches them: the move off
Postgres to the Delta table (which left no record, though
`3d694b541` and `75eb82003` did the work), and the choice of Delta over a
hand-rolled store, which `../filestore-plan.md` argues but no ADR states.