# Traceability

ISO/IEC/IEEE 42010 asks for **correspondence rules**: how the views relate to
each other and to the things they describe. This file is that correspondence,
in the one direction a reader actually needs — *I care about X, where do I
look, and what do I change?*

Every concern in [stakeholders.md](stakeholders.md) appears exactly once in the
first table. Every package in [dependency-rules.md](dependency-rules.md) is
reachable from the second.

## Concern → view → code

| Concern | Viewpoint | View | Where it lives | Verified by |
| --- | --- | --- | --- | --- |
| C1 concurrent pods do not lose writes | V2, V3 | `filestore-plan.md`, F4, F15, F29, F40 | `txn`, `filestore`, `objstore`, `engine` | `go test ./txn/... ./filestore/...` |
| C2 safe mid-upgrade | V2, V3, V4 | F19, F30; ADR-000002 | `deltalog`, `deltatable`, `gadb` | `go test ./deltalog/... ./gadb/...` |
| C3 authorization in one place | — *(gap G1)* | none declared | `permission`, `apikey`, `auth`, `keyring`, `integrationkey` | `go test ./permission/... ./auth/...` |
| C4 the API outlives its implementation | V0, V4 | `storage-backends.md`; ADR-000004 | `graphql2/schema.graphql`, `web/src/schema.d.ts` | `make generate`, then `npm run check` |
| C5 data survives a backend change | V0, V2 | `storage-backends.md` | `objstore`, `storagebackend`, `filestore` | `go test ./objstore/... ./storagebackend/...` |
| C6 a failure is not a refusal | V2, V3 | F40, F32 | `objstore`, `txn` | `go test ./objstore/...` |
| C7 failure modes written down | V3 | `filestore-failure-modes.md` | cited as `F<n>` in code comments | review; nothing mechanical |
| C8 a notification arrives once | V2, V3, V5 | F2, F8; `complex-features.md` | `engine`, `notification`, `notificationchannel`, `eventhub` | `go test ./engine/... ./notification/...` |
| C9 a new backend needs no engine change | V2 | `storage-backends.md` § "Adding a backend" | `objstore.Store`, `chunkstore.RecordStore`, `tablelog.Log` | `backendtest`, `objstoretest`, `chunkstoretest`, `tablelogtest` |
| C10 find the package a change belongs in | V1 | `dependency-rules.md` | all 45 top-level packages | `go test ./docs/architecture/` |
| C11 scoped verification | V5 | `copilot-instructions.md` | the `Makefile` targets | `make help` |

## View → what it changes

The reverse direction, for a reviewer deciding what a pull request is missing.

| Change | Also change |
| --- | --- |
| Add a top-level Go package | The layer table in `dependency-rules.md` **and** `layers_test.go`, in the same commit |
| Add an import that points outward | A row in the Deviations table, with a disposition — or fix the import |
| Rename or delete a package | The layer table in both files; the test fails on a stale entry |
| Resolve a deviation (D1–D4) | The Deviations table **and** its entry in `layers_test.go`; a leftover entry fails too |
| Add a failure mode to `filestore-failure-modes.md` | Cite it from the code it governs; add a row here if it answers a new concern |
| Make a decision worth re-reading | A new `../adrs/0000NN-*.md`, plus a row in [../adrs/README.md](../adrs/README.md) |
| Add a viewpoint, or close a gap (G1–G4) | `viewpoints.md`, and a column here |

## Coverage rule

Every concern C1–C11 appears in exactly one row of the first table, and every
top-level package appears in exactly one layer of `dependency-rules.md`. When a
concern is added to `stakeholders.md`, add the row here in the same change set.
Nothing checks this — `layers_test.go` checks packages, not prose — so it is a
manual review checkpoint, and the gap is recorded as such rather than hidden.

C3 is the one row with no declared view. It is the oldest hole in the
description: `permission` decides authorization from a context value, which
works, and nothing says so.