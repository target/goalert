# Storage Backends

GoAlert's data is one Delta table that every pod shares. Where it is kept is a
deployment's choice, and there are two options: a Delta table in an object
store, or Firestore. Every backend below is optional: a deployment names the
one it uses, and nothing of the others is configured, contacted or needed.
[filestore-failure-modes.md](filestore-failure-modes.md) has the rules they
follow (section I).

> **Fresh installs only.** Select the object store with `--storage-objects`.
> There is no import of an existing Postgres database.

## Choosing one

One URL says where the data is (`storagebackend.Config`):

| `Objects` | Holds the data in | Credentials |
| --- | --- | --- |
| `firestore://PROJECT/DATABASE/PREFIX` | Cloud Firestore, Native mode | application default credentials |
| `file:///PATH` | a local directory, for development | |

`Objects` has no default, and nothing falls back to anything else, so a pod that
was told the wrong thing stops instead of starting a second GoAlert (F27). URLs
can't hold secrets, since they end up in logs (F20).

`--storage-log` names something else that decides commits. It is empty by
default, which is the Delta log in the object store, and no other log is
registered, so setting it needs a driver of its own.

Build tag `goalert_no_firestore` leaves the Firestore driver and its SDK out of
a build.

| Backend | A commit is decided by | Needs | Other software can read it as |
| --- | --- | --- | --- |
| Delta in an object store | an object created with `ifGenerationMatch=0` | the settings in filestore-plan.md | Delta |
| Firestore | one document created | a database in Native mode, with no time-to-live policy | nothing: export it |

Both hold the same Delta table: the same log, data files and checkpoints. In a
store of files, any Delta reader can open it. In Firestore its files are
records, which only GoAlert reads, and cost more per byte, so that one suits an
installation that already runs on Firestore and wants no bucket.

## Concurrency

Every backend gives the same guarantee, which is Postgres's strictest:
transactions are serializable, over all pods.

- A transaction runs on the newest version and is published as the next one, in
  one atomic operation. If another pod published that version first, the
  transaction runs again on top of it (F4). Nothing is ever merged, and no two
  pods hold a lock on each other.
- A transaction is one commit whatever it touches, so an alert and its
  escalation state can't come apart (F2). Commits are not split by table or
  bucket to gain speed, for that reason.
- Transactions of a pod that wait for each other share a commit, so throughput
  grows with load instead of falling (F15).
- A commit uploads its data files in parallel, and a pod that lost a race
  uploads again only the files the other commit changed (F37, F40).
- Waits between retries grow, with jitter, up to a limit, and a pod that keeps
  losing reports `ErrConflicts` instead of trying forever (F40).
- A commit whose outcome is unclear is looked up before anything else happens
  (F32). A read can wait for the version a write returned (F29).

`filestore.DeltaOptions` has the controls:

| Option | Default | What it does |
| --- | --- | --- |
| `MaxBatch`, `BatchTimeout` | 256, 1 min | how many transactions share a commit, and how long one may take |
| `ConflictBackoff`, `MaxConflictBackoff`, `MaxConflicts` | 5 ms, 1 s, 20 | the waits after losing to another pod, and when to give up |
| `CommitAttempts`, `CommitBackoff` | 8, 100 ms | the tries to settle an unclear commit |
| `UploadConcurrency`, `LoadConcurrency` | 8, 16 | how many files are written, or read, at once |
| `PollInterval`, `MaxPollInterval` | 1 s, 10 s | how often a pod looks for other pods' commits |
| `TombstoneRetention`, `LogRetention`, `ChunkGracePeriod` | 7 days | how long what nobody should need is kept |

`DeltaDB.Conflicts` and `DeltaDB.Batches` count lost races and grouped commits,
and `BenchmarkDeltaPods` measures pods that change one row and different ones.

## How each works

**Delta in an object store** is described in filestore-plan.md.

**Document databases** limit the size of a record, so `objstore/chunkstore`
splits large objects. An object is published by creating one document, its
manifest, atomically. Up to 128 KiB, which is nearly every commit and most data
files, the object is in the manifest, so it takes one request to write and one
to read. A larger one is in chunks that are stored first. Objects are checked
against a SHA-256 digest when they are read. `CollectGarbage`, which `Vacuum`
and `CleanLog` run, deletes the chunks that failed uploads and deleted objects
leave (F42).

**Firestore** keeps two collections, `goalert_manifests` and `goalert_chunks`.
Exempt the fields `inline` and `data` from indexing, which would only cost
writes, and turn on delete protection.

`CheckSettings` reports settings that break a backend: lifecycle rules,
retention, time to live, indexes, weak consistency (F34, F44).

## Adding a backend

1. Pick the port.
   - Storage for whole objects with an atomic create: `objstore.Store`.
   - A document database: `chunkstore.RecordStore`, nine small operations on
     records. `chunkstore.New` makes an `objstore.Store` of it.
   - A log of another kind altogether: `tablelog.Log`.
2. Get the errors right, since that is where data is lost. A write that did not
   happen, one that may have, and refused credentials are three different
   errors, and a record is missing only if the service says that it is the
   record. SDKs retry on their own.
3. Pass the port's suite, `objstoretest`, `chunkstoretest`, `tablelogtest` or
   `backendtest`, which runs several pods at once. Use the real SDK, against
   the service's emulator or a server that speaks its protocol, as
   `firestorestore/fake_test.go` does.
4. Register a driver for its URLs (`storagebackend.RegisterObjects` or
   `RegisterLog`), add it to `storagebackend/all` with a build tag, and check
   its settings.
5. List what it can get wrong in filestore-failure-modes.md first.

Nothing in the stores, the engine or the API changes.

## What has been tested where

| | Suites | Emulator | The service |
| --- | --- | --- | --- |
| A local directory | yes | none | none |
| Firestore | yes, real SDK and a fake server | Google's emulator, in CI | `GOALERT_TEST_FIRESTORE_PROJECT` |

Set the variables in the last column to run a backend's tests against the
service, for example:

    GOALERT_TEST_FIRESTORE_PROJECT=my-project go test -run Live ./objstore/firestorestore/

They write under prefixes, or to tables, of their own.