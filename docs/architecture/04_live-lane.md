# Browser planning lane

The web workbench uses the TypeScript planner in `frontend/src/engine/planner.ts` and the bounded uncertainty solver in `frontend/src/engine/recourse.ts`. Both consume the synthetic mission input schema. The browser recalculates after a user changes method or edge availability; no network service or GPU runtime is required.

## Consistency and limits

`frontend/src/engine/planner.test.ts` checks deterministic routes, assignments, feasibility constraints, input rejection, and parity against the Python fixture. The recourse suite checks parity against Python on a committed finite uncertainty request. This is cross-implementation consistency, not an independent oracle for correctness.

The default mission has three nodes and two edges. It is a demonstration of software behavior, not a performance benchmark. Its edge hazard weight is an ordinal cost input, not an estimated probability. Energy uses a declared watt-hour-per-metre coefficient; no aircraft dynamics or battery telemetry are modeled. A route result does not prove a physical passage is clear or safe.

## Execution

- The Python CPU path validates a request, runs one declared method, and serializes a deterministic result.
- The browser TypeScript path validates the same request and computes a local preview.
- The finite uncertainty solver is bounded to six tasks, three robots, eight uncertain edges, four battery scales, and 128 enumerated scenarios.
- No live robot, simulator, perception model, world model, or GPU lane is active.
