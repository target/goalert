# The GoAlert Architecture Description

This directory is GoAlert's **architecture description**: the work products that
express the architecture, kept apart from the design that implements it. It
follows the vocabulary of ISO/IEC/IEEE 42010 (stakeholders, concerns,
viewpoints, views) and the process expectations of ISO/IEC/IEEE 42020, which
says architecture work products belong in a *repository* that is "used to
facilitate widespread access, enable auditing and encourage future reuse"
(42020, 7.3 and 11.3).

It exists because GoAlert had detailed descriptions of *parts* — the Delta
storage plan, its failure modes, five ADRs — and no description of the whole:
no list of who cares about what, no statement of the rules a package import has
to obey, and nothing that notices when the code stops matching the description.

```
   L4  composition   app  cmd  devtools  test
   L3  interface     graphql2  genericapi  eventhub  dataloader
   L2  domain        alert  escalation  schedule  user  …  (21 packages)
   L1  storage       txn  objstore  filestore  gadb  deltalog  …
   L0  kernel        util  validation  permission  timezone  …
```

An import points inward or sideways, never outward. The table is declared in
[dependency-rules.md](dependency-rules.md) and checked by
[`layers_test.go`](layers_test.go).

## Reading order

| If you want to know | Read | Answers |
| --- | --- | --- |
| Who this is for and what they worry about | [stakeholders.md](stakeholders.md) | concerns C1–C11 |
| Which lens covers which worry | [viewpoints.md](viewpoints.md) | viewpoints V0–V5 |
| Which worry is answered where, in code | [traceability.md](traceability.md) | concern → view → package |
| What an import may point at | [dependency-rules.md](dependency-rules.md) | layers L0–L4, deviations |
| Why a decision was made | [../adrs/](../adrs/README.md) | ADR-000001…000005 |

[traceability.md](traceability.md) is the entry point if you only read one file.

## Conformance

GoAlert claims **tailored conformance** to ISO/IEC/IEEE 42020 (42020, 4.2):
the Architecture Governance and Management processes are not run as such — a
small project does not have an architecture board — while Architecture
Conceptualization, Elaboration, Evaluation and Enablement are, in a reduced
form. Concretely:

- **Elaboration** — viewpoints are declared with their purpose, scope and the
  concerns each addresses ([viewpoints.md](viewpoints.md)), and each view is
  located. This is 42020 10.4.1 and 10.4.3.
- **Evaluation** — findings are recorded as deviations rather than silently
  accepted: [dependency-rules.md](dependency-rules.md) lists every import that
  breaks a layer rule, with a disposition for each. This is 42020 9.4.
- **Enablement** — the layer table is machine-checked by
  [`layers_test.go`](layers_test.go), so a drift is a failing test rather than
  a review comment. This is 42020 11.4.3 (manage the process enablers).
- **Governance** — *not* claimed. There is no architecture board; decisions are
  recorded in [../adrs/](../adrs/README.md) and reviewed in the pull request
  that makes them.

Declaring the tailoring is the point: an unstated scope makes every gap look
like an oversight.

## What is deliberately not here

The heavy documents stay where they are. A viewpoint may be satisfied by a view
written years ago somewhere else in `docs/`; moving it would break the links
from [CONTRIBUTING.md](../../CONTRIBUTING.md) and the top-level README.

- `../filestore-plan.md` — the Delta table in an object store, phase by phase.
- `../filestore-inventory.md` — what each table is for.
- `../filestore-failure-modes.md` — F1…F65, the rules the storage follows.
- `../storage-backends.md` — choosing between the object store and Firestore.
- `../complex-features.md` — the phased approach to a large feature.

`viewpoints.md` points at each of these from the viewpoint that owns it.

## Changing this

A change to the architecture is a change here. The rules that make it
checkable live in [dependency-rules.md](dependency-rules.md), and
[`layers_test.go`](layers_test.go) fails when the code and the rule disagree:

    go test ./docs/architecture/

Adding a package means adding it to the layer table, in the same change set —
the test fails on an undeclared package, so it cannot be skipped.