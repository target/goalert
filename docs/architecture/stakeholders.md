# Stakeholders and Concerns

ISO/IEC/IEEE 42020 10.4.1 c) asks an architecture effort to "determine the set
of stakeholder concerns and architecture objectives that will be addressed".
Nothing in GoAlert answered that, so concerns are numbered here and cited by
number everywhere else: [viewpoints.md](viewpoints.md) says which viewpoint
addresses which concern, and [traceability.md](traceability.md) says where each
one is answered in the code.

A concern is a worry about the system, phrased so that someone could disagree
about it. "Good architecture" is not a concern.

## Stakeholders

| | Stakeholder | Wants from GoAlert |
| --- | --- | --- |
| S1 | On-call engineer | To be paged for the right thing, once, at the right time |
| S2 | Responder / team admin | Rotations, overrides and escalations that do what the schedule says |
| S3 | Integrator | A stable API to raise, close and query alerts from another system |
| S4 | Deployment operator | Pods that can be started, stopped, scaled and upgraded without a lock step |
| S5 | Maintainer | To change the system without breaking an installation already running |
| S6 | Contributor | To find where a change belongs, and to know when it is done |
| S7 | Security reviewer | One place that decides who may do what, and keys that are not in the logs |
| S8 | CI | A change verified by a command that finishes |

## Concerns

### Correctness and change

| | Concern | Why it matters |
| --- | --- | --- |
| C1 | Concurrent pods do not lose or reorder writes | Two GoAlerts share one Delta table; a lost update is a wrong page (F4) |
| C2 | A change is safe for an installation mid-upgrade | The old version may still be running against new data (F19, F30) |
| C3 | Authorization is decided in one place | A new endpoint that forgets the check is a silent hole |
| C4 | The public API outlives its implementation | Integrators cannot track a schema that moves every release |

### Storage and operation

| | Concern | Why it matters |
| --- | --- | --- |
| C5 | Data survives a backend change | The store is a deployment choice, not a code choice |
| C6 | A failed operation is distinguishable from a refused one | Retrying a write that did happen is worse than failing (F40) |
| C7 | Every failure mode is written down before it happens | The storage code is the part that loses data |

### Delivery and change cost

| | Concern | Why it matters |
| --- | --- | --- |
| C8 | A notification reaches its destination once, and says so | A duplicate page or a swallowed alert is the whole product |
| C9 | A new storage backend needs no change to the engine or the API | Otherwise every backend is a fork |
| C10 | A contributor can find the package a change belongs in | 45 top-level packages with no declared rule is a guess, not a design |
| C11 | Verification is scoped to what changed | `./...` after every edit does not fit the development box |

## Objectives

These are the architecture objectives the concerns add up to, phrased the way
42020 10.4.1 d) asks for them — scope and level of detail included.

| | Objective | Scope | Out of scope |
| --- | --- | --- | --- |
| O1 | The layer a package sits in is declared and checked, not inferred | Go packages in this module | The TypeScript side, which has its own module boundaries |
| O2 | Every concern above is answered by a named view | The whole system | Sub-system designs already documented elsewhere |
| O3 | Every deviation from a rule is written down with a disposition | Layer rules only | Style, naming and lint, which `golangci-lint` owns |
| O4 | The description stays readable by one person | All of `docs/architecture/` | A reference manual |

## Not a concern here

Memory limits, concurrency limits and the cost of running the tests are
constraints on *how* the work is verified, not on the architecture. They are
recorded in [../../.github/copilot-instructions.md](../../.github/copilot-instructions.md)
and in C11, and they change no view.