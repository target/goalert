# GoAlert — Agent Instructions

## Project Overview

GoAlert is an on-call scheduling and incident management system. It is a
**polyglot** repository: a Go backend (`module github.com/target/goalert`,
go 1.26) plus a React/TypeScript frontend under `web/src/app`, with Cypress
e2e tests in `web/src/cypress` and jest unit tests rooted at `web/src`.

Because the repo is large (115 Go packages, ~400 frontend files) and this
development box is memory-constrained (~7.4 GB RAM, low disk headroom),
**how** you scope verification matters as much as what you verify.

## Verification Commands

| Purpose | Whole-repo (slow) | Scoped (fast) |
|---------|-------------------|---------------|
| Go vet | `go vet ./...` (~35–67s) | `go vet ./alert/...` (~1s) |
| Go build | `go build ./...` (~130s) | `go build ./alert/...` |
| Go tests | `go test -count=1 ./...` (~70s) | `go test ./alert/...` |
| Frontend types | `npx tsc -p web/src/app/tsconfig.json` | `npx tsc --noEmit <file>` |
| Lint | `npm run check` (tsc app + cypress) | — |
| JS tests | `npx jest` | `npx jest --testPathPattern <pat>` |

### Scope your checks to what you changed

**This is the single biggest speed lever in this repo.** Running `go vet ./...`
or a full `tsc` after *every edit* dominated wall-clock in past sessions.

- After editing a package, run `go vet ./that/package/...` — not `./...`.
- Reserve `go vet ./...` / `npm run check` for a final pass before you declare
  the work done, not after each intermediate edit.
- `tsc` is configured `incremental` with a shared `tsBuildInfoFile` under
  `node_modules/.cache/`, so repeat runs of the same project are ~2× faster
  than a cold run. Don't delete the `.tsbuildinfo` files.

### Known baseline failure

`npx tsc -p web/src/app/tsconfig.json` exits non-zero on the pre-existing tree
(~5–34 type errors depending on in-flight edits). This is **not** something you
introduced. Compare error counts against the baseline before and after your
change rather than expecting a clean exit.

## Conventions

- **Go:** follow existing package layout; generated code lives in `web/src`
  (e.g. `web/src/schema.d.ts`) via `make generate`.
- **Frontend:** TypeScript + React with `jsx: react`; `strict` and
  `noUnusedLocals` are on, so unused imports/locals are errors.
- `make check` runs `check-go` + `check-js`; `make test` runs jest. Use
  `make help` for the full target list.
- `web/src/build` and `bin` are build output and are excluded from tsc.

## Working Efficiency

- **Prefer `grep`/`glob` with path scoping** over repo-wide searches. An
  unscoped glob walks `node_modules` (~160k files) and is slow here.
- **`go` is already on PATH** (`C:\Program Files\Go\bin` is in the machine
  PATH). Do not re-prepend it to `$env:PATH` on every command.
- **Run subagents with `mode: "background"`** and read results once at the end,
  instead of blocking on each one. Long parallel surveys are fine; serialized
  blocking polls are what make sessions slow.
- **Poll CI asynchronously.** Launch `gh run watch`/`gh run view` in a
  background shell rather than `Start-Sleep`-ing in the foreground.