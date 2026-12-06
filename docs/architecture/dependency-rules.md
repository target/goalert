# Dependency Rules

The structural view (V1). It answers one question — *may this package import
that one?* — and it is the only view here that a program checks.

## The rule

```
   L4  composition   may import any layer
   L3  interface     may import L0–L3
   L2  domain        may import L0–L2
   L1  storage       may import L0–L1
   L0  kernel        may import L0
```

An import is allowed when the target's rank is **less than or equal to** the
importer's. Outward imports are drift, with the exceptions in
[Deviations](#deviations) below.

Two packages in the same layer may import each other. That is a deliberate
weakening of the adjacent-layer restriction in 42020 E.4.3.6: the 21 domain
packages form a genuine web (`schedule` → `notification` → `alert`, and back),
and forcing a strict order would mean inventing an interface per edge to satisfy
a rule nobody would otherwise break.

Sub-packages inherit their parent's layer. `util/log`, `util/sqlutil` and
`util/errutil` are all L0; `storagebackend/all`, `storagebackend/firestore` and
`graphql2/graph` inherit L1 and L3 respectively. A sub-package that needs a
different layer is evidence that it should be promoted to a top-level package.

## The layers

Rank, layer, and the top-level packages in it. `_test.go` files are not counted
toward a package's imports (see G4 in [viewpoints.md](viewpoints.md)).

### L0 kernel — rank 0

Understands no part of GoAlert. Everything else may use these.

`ctxlock` · `expflag` · `permission` · `retry` · `timezone` · `util` (and
`util/calllimiter`, `util/errutil`, `util/jsonutil`, `util/log`, `util/privnet`,
`util/sqlutil`, `util/timeutil`) · `validation` (and `validation/validate`) ·
`version`

### L1 storage — rank 1

The Delta table and the ports below it. Knows nothing about on-call.

`deltalog` · `deltatable` · `filestore` · `gadb` · `objstore` (and
`objstore/chunkstore`, `objstore/firestorestore`) · `storagebackend` (and
`storagebackend/all`, `storagebackend/backendtest`, `storagebackend/dir`,
`storagebackend/firestore`) · `tablelog` · `txn`

`gadb` is the sqlc-generated table accessors (ADR-000002). It imports nothing
inside the module, which is why 10 domain packages can share it without forming
a dependency on any of them.

### L2 domain — rank 2

On-call, in Go. The largest layer, and the one that carries the product.

`alert` · `apikey` · `assignment` · `auth` · `config` · `deltastores` ·
`engine` · `escalation` · `integrationkey` · `keyring` · `label` · `limit` ·
`notice` · `notification` · `notificationchannel` · `oncall` · `override` ·
`schedule` · `search` · `service` · `user`

### L3 interface — rank 3

Ways in and ways out. Translates between a protocol and the domain.

`dataloader` · `eventhub` · `genericapi` · `graphql2`

### L4 composition — rank 4

Wires the rest together and runs it. Nothing may import these.

`app` (and `app/lifecycle`) · `cmd/goalert` · `devtools` (and everything under
it) · `test`

`deltastores` is L2, not L4, even though it opens every table in one place: it
imports only L0–L2, and `engine` needs it. Putting it at L4 would make
`engine` → `deltastores` an outward import and force a port that would only
move the same dependency one directory.

## Deviations

Four imports break the rule. Each is a finding with a disposition, per
42020 7.4.4 h) ("conform … including deviations and dispensations"). All four
are encoded in [`layers_test.go`](layers_test.go), so a fifth one fails the
build and removing one of these makes the test fail until the entry is deleted.

| # | From | To | Rank | Why it happens | Disposition |
| --- | --- | --- | --- | --- | --- |
| D1 | `util/errutil` | `limit` | 0 → 2 | `limiterror.go` turns a rate-limit error into an HTTP response, so a kernel helper knows one domain type. | **Accept, narrow later.** Move the translation to L3, where the HTTP error is already produced. Until then `errutil` is the only kernel package that knows a domain type. |
| D2 | `timezone` | `txn` | 0 → 1 | `timezone/store.go` persists zones through a transaction. | **Accept, split later.** `timezone` would become two packages: zone lookup (L0) and the zone store (L2). Blocked on nobody; it is churn, not a design question. |
| D3 | `apikey` | `graphql2` | 2 → 3 | `store.go` calls `graphql2.QueryFields` to validate a stored query. | **Fix first.** A domain validator should not need a GraphQL parser. Parse where the query is accepted (L3) and store the validated form. This is the one deviation with no cost to keeping it. |
| D4 | `engine` | `app/lifecycle` | 2 → 4 | The dispatch engine honours a pause/resume switch owned by the composition root. | **Accept as a port.** `app/lifecycle` imports nothing inside the module, so it is misfiled rather than outward. Moving it to L0 removes the deviation with no code change beyond import paths. |

D1, D2 and D4 are all the same shape: **a package that belongs one layer inside
sits one layer outside.** None of them is a missing interface. That is worth
knowing before adding a `ports` package — it would not fix any of the four.

## Checking it

    go test ./docs/architecture/

The test walks every `.go` file in the module, resolves each in-module import to
its layer, and fails on:

- an outward import that is not a listed deviation;
- a top-level package on disk that no layer declares (a new package must choose
  a layer, in the change set that adds it);
- a declared package that is no longer on disk (a renamed package must be
  removed from the table).

It reports the deviation table by name, so the message says *which* dispensation
it is using rather than only that one was allowed.

### Known limits

- Non-test files only (G4). A `_test.go` file may import any layer.
- Static imports only. A dependency established at runtime — an interface
  satisfied in `app`, a driver registered by `storagebackend/all` — is invisible
  here, and is the reason L4 exists as a layer rather than a convention.
- The rank table is duplicated between this file and `layers_test.go`. The test
  parses no prose, so the two cannot drift silently: the test's copy is the one
  that runs, and this table cites it.