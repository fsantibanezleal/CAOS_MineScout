# System Design Document

## Problem and non-goals

Mine planning and robotics teams need reproducible rehearsal of autonomous aerial inspection after underground blasting. The research prototype plans task assignment and routes on explicitly synthetic graphs. It does not control robots, measure gas, assess ground stability, clear personnel entry, certify mine safety, or model a real site.

## Executive brief

Data file: content/executive.json

The executive view frames this operational problem for mine safety, planning, and robotics roles. Its numerical claims must cite source evidence. No product effectiveness claim is made.

## Research basis

The simultaneous assignment teaching reference uses SciPy linear_sum_assignment at https://docs.scipy.org/doc/scipy/reference/generated/scipy.optimize.linear_sum_assignment.html. It solves the initial one-task matrix and differs from the sequential product auction.


The charging aware comparison is documented at https://doi.org/10.1038/s41598-026-65759-z and the device requirements at https://docs.nvidia.com/learning/physical-ai/getting-started-with-isaac-sim/latest/building-and-importing-robots-in-isaac-sim/01-getting-around-isaac-sim.html. These sources inform scope and hardware constraints.

NordstrÃ¶m et al. document post-blast inspection for unstable ground and lingering gases, including a field demonstration at depth ([doi:10.1002/rob.22500](https://doi.org/10.1002/rob.22500)). Dahlquist et al. report auction task allocation and field deployment of three aerial agents underground ([study](https://arxiv.org/abs/2501.10262)). MSHA reports mining fatality counts across sectors ([FY2024 data](https://www.msha.gov/sites/default/files/Data_Reports/Charts/FY2024-MSHA-ataGlance-1-31-2025.pdf)); these counts do not establish robot-addressable risk. NVIDIA documents simulation, synthetic-data and model roles, including ([Isaac Sim 6.2 workstation requirements](https://docs.nvidia.com/learning/physical-ai/getting-started-with-isaac-sim/latest/building-and-importing-robots-in-isaac-sim/01-getting-around-isaac-sim.html)) and ([Cosmos Transfer's structured visual transformations](https://developer.nvidia.com/blog/scale-synthetic-data-and-physical-ai-reasoning-with-nvidia-cosmos-world-foundation-models)); vendor material informs tool roles and device limits, not efficacy. See [research/problem-and-evidence.md](../research/problem-and-evidence.md).

UNVERIFIED: no operator has validated MineScout's model, inputs, outputs, or safety boundary.

## Sizing and contracts

Input contract is JSON `minescout.input/v2`; output is `minescout.result/v1`. Schemas: `docs/contracts/schemas/minescout-input.schema.json` and `minescout-result.schema.json`. Distances use metres, speed metres/second, time seconds, energy watt-hours. Hazard index is ordinal [0,1], never probability. Reject duplicates, invalid references, nonfinite or out-of-range values. Enforced input limits are 500 nodes, 2,000 edges, 20 robots and 200 tasks. Recourse separately allows 6 tasks and 3 robots. Unmeasured performance at the caps remains provisional.

## Technology and versions

Python 3.12 standard library provides the CPU planner. The browser uses React and TypeScript. The verified RTX 4070 has 8 GB VRAM. No GPU runtime or model is installed in this product.

| component | package | version | use | alternative considered |
|---|---|---|---|---|
| Web | @fasl-work/caos-app-shell | 0.26.4 | Shared application shell | Standard library or existing runtime considered against required capability |
| Web | @types/node | 24.19.1 | Node types | Standard library or existing runtime considered against required capability |
| Web | @types/react | 19.3.0 | React types | Standard library or existing runtime considered against required capability |
| Web | @types/react-dom | 19.3.0 | React DOM types | Standard library or existing runtime considered against required capability |
| Web | @vitejs/plugin-react | 6.1.1 | React build integration | Standard library or existing runtime considered against required capability |
| Python | fastapi | 0.135.3 | Optional read-only HTTP API | Standard library or existing runtime considered against required capability |
| Python | httpx | 0.28.1 | HTTP contract tests | Standard library or existing runtime considered against required capability |
| Python | ipykernel | 7.4.0 | Notebook kernel | Standard library or existing runtime considered against required capability |
| Python | jsonschema | 4.26.0 | JSON Schema validation | Standard library or existing runtime considered against required capability |
| Web | katex | 0.19.1 | Mathematical notation | Standard library or existing runtime considered against required capability |
| Web | lucide-react | 1.52.0 | Interface icons | Standard library or existing runtime considered against required capability |
| Python | matplotlib | 3.11.2 | Notebook figures | Standard library or existing runtime considered against required capability |
| Web | minimatch | 11.0.1 | Build or test dependency | Standard library or existing runtime considered against required capability |
| Python | nbclient | 0.11.0 | Notebook execution | Standard library or existing runtime considered against required capability |
| Python | nbformat | 5.11.1 | Notebook format | Standard library or existing runtime considered against required capability |
| Python | numpy | 2.4.6 | Notebook numerical arrays | Standard library or existing runtime considered against required capability |
| Python | openapi-spec-validator | 0.9.0 | OpenAPI validation | Standard library or existing runtime considered against required capability |
| Web | openapi-typescript | 7.13.0 | Contract type generation | Standard library or existing runtime considered against required capability |
| Web | playwright | 1.63.0 | Headless browser gates | Standard library or existing runtime considered against required capability |
| Python | pytest | 9.1.1 | Python tests | Standard library or existing runtime considered against required capability |
| Web | react | 19.3.0 | Browser components | Standard library or existing runtime considered against required capability |
| Web | react-dom | 19.3.0 | Browser rendering | Standard library or existing runtime considered against required capability |
| Web | react-router | 8.4.0 | Browser routes | Standard library or existing runtime considered against required capability |
| Python | ruff | 0.15.18 | Python lint | Standard library or existing runtime considered against required capability |
| Python | scipy | 1.18.1 | Notebook scientific environment | Standard library or existing runtime considered against required capability |
| Web | typescript | 5.9.3 | Type checking | Standard library or existing runtime considered against required capability |
| Web | uplot | 1.6.32 | Plots | Standard library or existing runtime considered against required capability |
| Web | vite | 8.3.5 | Browser bundling | Standard library or existing runtime considered against required capability |
| Web | vitest | 5.0.3 | Browser unit tests | Standard library or existing runtime considered against required capability |
| Web | zustand | 5.0.15 | View state | Standard library or existing runtime considered against required capability |
| Python | uvicorn | 0.44.0 | Optional HTTP server | Static hosting is the default |

## Resources

| stage | memory | disk | time | where it runs |
|---|---|---|---|---|
| bake | target <512 MiB RSS; see measured-resources.md | target <10 MiB artifacts | see measured-resources.md for planner timing; bake timing remains unmeasured | local CPU |
| tests | bounded fixtures; measured by runner | temporary only | suite duration recorded | local/CI CPU |
| build | Node memory; not yet measured | dependency install + static output | build duration recorded | CI CPU |
| deploy | static hosting | static artifact | hosted workflow duration | GitHub Pages |

Current device is RTX 4070 with 8 GB VRAM, 47.7 GiB installed RAM and 0.6 GiB free project-drive space at the 2026-12-15 check. Isaac Sim is below its current workstation GPU and storage minimums; documented Cosmos profiles exceed local memory. GPU workflows were not attempted.

## Lanes

The implemented offline CPU planner provides priority-greedy and sequential auction assignment on synthetic graphs. The browser mirrors both methods in TypeScript and exposes their assumptions. The auction is a small graph adaptation of published underground multi-agent coordination; it does not reproduce that system's communication mesh, onboard behavior trees, 3-D navigation or field deployment. No robot connection, model inference, or GPU lane is active. Future generated imagery must remain separate from physical evidence.

## Method ladder

| id | tier | method | acceptance criterion | gate |
|---|---|---|---|---|
| M-1 | classical | priority-greedy allocation with risk-weighted Dijkstra | exact tiny-graph routes, feasibility invariants, deterministic output | `tests/unit/test_planner.py` |
| M-2 | sota | sequential auction assignment with risk-aware route costs, adapted to the declared graph and resource constraints | deterministic feasible bids, paired-scenario coverage/time/energy comparison against M1 and an exact tiny-instance oracle | `tests/unit/test_planner.py::test_adversarial_auction_never_exceeds_reserve_and_is_deterministic` |
| BS-1 | beyond | budgeted common-commitment allocation with exact scenario-specific recourse on a finite closure/battery uncertainty set | maximize worst-case covered task priority, then minimize worst-case time and energy while preserving feasibility for every scenario | `tests/unit/test_recourse.py::test_adversarial_budget_expands_the_finite_set_and_closures_are_not_traversed` |

## Beyond the state of the art

BS-1 is an implemented research hypothesis, not an established novelty or superiority claim. For tiny inputs, it enumerates a finite uncertainty set with a declared event budget, chooses one common protected task/robot commitment feasible in every scenario, and solves the remaining assignment exactly after each scenario is observed. The protected task is the first task of its assigned robot. Each leg follows the deterministic risk-weighted shortest path. The solver enumerates all task orders and subsets per robot and combines disjoint subsets; tasks may remain unassigned. Exactness is restricted to these leg paths and independent robot resources. The current bound is six tasks, three robots, eight uncertain edges, four battery scales, and 128 generated scenarios. The objective is lexicographic: maximize worst-case covered priority, minimize worst-case summed robot time, then energy, with stable identifier ties. Falsify a claimed advantage if an exact matched recourse oracle or priority-greedy policy dominates coverage, duration, energy, or feasibility under a preregistered equal scenario and compute budget. This prototype's finite set is authored and synthetic; no general uncertainty distribution, safety probability, mine risk score, superiority, or field benefit is claimed.

## Cases

Synthetic case categories: connectivity/closure, battery reserve, task priority, multi-robot competition, communication partition, and infeasibility. Fixtures must never be described as mine replicas. Six authored synthetic missions cover these planning conditions.

## Oracles

The ordered synthetic world simulator in `pipeline.minescout.world` applies movement, inspection and closure observations to a copy of the mission state. Each move checks edge connectivity, closure, battery reserve and per robot time. Inspection requires the robot to be at the task node and prevents duplicate completion. An invalid event rejects the request. The result records state after each event for deterministic replay.

The event order is supplied by the caller and has no global clock semantics. Movement is instantaneous as a state transition with a calculated per robot time increment. The simulator excludes continuous dynamics, collisions, communications and energy during inspection. It is a symbolic model and has no NVIDIA model inference or physical safety validation. Request and result schemas are in the contract catalog.

Known shortest paths, independent exhaustive assignment on tiny graphs, direct energy/time arithmetic, and invariants are the oracles. Refuse malformed data and retain infeasible tasks as unassigned. Generative models and human-readable plausibility are not correctness evidence.

## Deploy driver

The target is GitHub Pages. CI produces the site artifact once and deployment consumes that exact successful main-commit artifact. Release requires published manuscript records, browser acceptance and a live build identity check. The custom domain and HTTPS remain unverified until deployment.

## Risks and kill criteria

Synthetic geometry and scalar energy simplify real flight; hazard weights are not calibrated; greedy assignment can be suboptimal; outputs could be mistaken for safety clearance. Remove operational framing if safety-role review finds ambiguity. No site use before independent engineering and safety validation.

## ADR fit

| ADR | disposition |
|---|---|
| 0057 | static replay product archetype adopted |
| 0069 | synthetic methods and reproducible exports implemented; field evidence remains absent |
| ADR-0070 | focus applies to the MineScout workbench | `frontend/src/App.test.tsx::the App route opens Focus mode` |
| 0074 | no training or heavy work in CI |
| 0075 / 0080 | design-first, dimensioned contracts adopted |
| 0082 | catalog and story implemented; rendered acceptance remains open |

## Visualization catalog

| id | question | data contract | kind | interactions | linked views | placement |
|---|---|---|---|---|---|---|
| V1 | Which tasks are assigned? | result assignments | matrix | filter robot | V2,V5 | App |
| V2 | Which edges form each route? | graph plus result edge IDs | network | select robot | V1,V3 | App |
| V3 | Which constraint binds? | battery and elapsed fields | linked bars | select robot/task | V2,V5 | App |
| V4 | How do outcomes vary by scenario? | batch results | small multiples | select scenario | V1,V6 | Experiments |
| V5 | What remains unassigned? | unassigned IDs | table | sort by priority | V1,V3 | App |
| V6 | Which evidence supports the framing? | source register | evidence map | open citation | V4 | Introduction |
