# Viewpoints

An architecture viewpoint governs the views created under it and addresses a
particular set of stakeholder concerns (42020 10.4.3 NOTE 2). Six are declared
here, with the purpose, scope, model kind and selection rationale that
10.4.3 d) and e) ask for. Four of the six are already satisfied by documents
that predate this file; the viewpoint is what makes that discoverable.

The fifth column is the one that matters in review: **when a change touches a
concern, this is the view that has to change with it.**

## V0 — Context

| | |
| --- | --- |
| **Concerns** | C5, S1–S8 |
| **Purpose** | What GoAlert is, and what sits outside it |
| **Scope** | The running system and its environment; no internals |
| **Model kind** | Context diagram plus a prose boundary statement |
| **Rationale** | 42020 E.4.2.2 treats the contextual view as the starting point for everything else. GoAlert's boundary is unusually wide — object store *or* Firestore, Event Hub, an OIDC provider, SMS and voice providers — so stating it once prevents each reader from drawing a different one. |
| **View** | The layer sketch and the boundary list in [README.md](README.md); per-backend detail in [../storage-backends.md](../storage-backends.md) |

## V1 — Structural (packages and layers)

| | |
| --- | --- |
| **Concerns** | C10, C9, C2 |
| **Purpose** | Say which package may import which, so a new package has an obvious home and a reviewer has an obvious test |
| **Scope** | Go packages in this module. Not the TypeScript tree, which has its own boundaries under `web/src/app` |
| **Model kind** | Typed layer model: an ordered set of layers, package membership, and an allow-list of deviations |
| **Rationale** | The repository has 45 top-level Go packages and no declared rule, so placement is a matter of taste — the situation 42020 E.2.1 calls *architecture as constraint*: close off the part of the design space that produces undesirable emergent properties. Layered architecture (E.4.3.6) is chosen over a strict adjacent-layer rule because 21 domain packages legitimately call each other; the rule is "inward or sideways, never outward". |
| **View** | [dependency-rules.md](dependency-rules.md), enforced by [`layers_test.go`](layers_test.go) |

## V2 — Data and storage

| | |
| --- | --- |
| **Concerns** | C1, C2, C5, C6, C9 |
| **Purpose** | Where the data lives, what a transaction means across pods, and how a backend is added |
| **Scope** | The Delta table, its two backends, the commit protocol, and the ports a new backend implements |
| **Model kind** | Plan, inventory and an options table |
| **Rationale** | This is the highest-risk part of the system and it is already the best-documented; the viewpoint exists so that a reader looking for "how is data stored" finds it instead of `gadb`. |
| **View** | [../filestore-plan.md](../filestore-plan.md) (design), [../filestore-inventory.md](../filestore-inventory.md) (tables), [../storage-backends.md](../storage-backends.md) (choice and the add-a-backend procedure) |

## V3 — Operational failure modes

| | |
| --- | --- |
| **Concerns** | C6, C7, C8 |
| **Purpose** | Enumerate what can go wrong, and the rule that answers each one |
| **Scope** | Storage and commit behaviour, plus the upgrade-safety rules an installation depends on |
| **Model kind** | A numbered list of failure modes (F1…F65) with the rule and the mitigation for each |
| **Rationale** | 42020 9.4 is the architecture *evaluation* process, and GoAlert already runs it in the strongest form this repo has: a written finding per risk. The F-numbers are cited from code comments and from ADRs, so they are part of the description, not decoration. |
| **View** | [../filestore-failure-modes.md](../filestore-failure-modes.md) |

## V4 — Decisions

| | |
| --- | --- |
| **Concerns** | C2, C4, C10 |
| **Purpose** | Record a decision, its drivers, the options and the consequences, so the reasoning survives |
| **Scope** | Choices a later contributor would otherwise re-litigate |
| **Model kind** | MADR: status, acceptance criteria, context, drivers, options, outcome, consequences |
| **Rationale** | 42020 7.4.4 k) asks for decisions to be managed as work products. Five exist, all accepted, with a template; what was missing is an index and a stated status convention, which is [../adrs/README.md](../adrs/README.md). |
| **View** | [../adrs/](../adrs/README.md), using [../adrs/template.md](../adrs/template.md) |

## V5 — Development process

| | |
| --- | --- |
| **Concerns** | C8, C11 |
| **Purpose** | How a change is sized, split, reviewed and verified here |
| **Scope** | Feature delivery and the verification commands, including which are slow |
| **Model kind** | Process guidance plus a command table |
| **Rationale** | Two documents already cover this and neither mentions the other. Splitting them further would be noise; the viewpoint records that both belong to the same concern, and that C11 (scoped verification) is a first-class constraint rather than a tip. |
| **View** | [../complex-features.md](../complex-features.md) (sizing and phasing), [../../.github/copilot-instructions.md](../../.github/copilot-instructions.md) (verification commands and their cost) |

## Gaps

Stated per 42020 9.4.8, so they are findings and not omissions.

| | Gap | Effect |
| --- | --- | --- |
| G1 | No viewpoint for **security and identity** | C3 is answered only by `permission` and `keyring`; nothing declares the rule "authorization is decided in `permission` and nowhere else". Candidate for V6 if a change forces it. |
| G2 | No viewpoint for **observability** | Metrics and logs exist (`engine/metrics.go`, `logging/`) with no declared view. |
| G3 | V1 covers Go only | The React tree under `web/src/app` has no declared module rule, so C10 is half answered. |
| G4 | `layers_test.go` reads non-test files only | A test file may import any layer. Deliberate: tests sit at the outer edge. It means drift can hide in `_test.go`. |