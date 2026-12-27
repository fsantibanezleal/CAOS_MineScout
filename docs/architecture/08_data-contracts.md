# Data contracts

The [catalog](../contracts/catalog.md) owns versions, schema paths, examples and missing-data behavior.
The [OpenAPI document](../contracts/api.openapi.json) describes the optional read-only HTTP interface.

## Mission and planning

The input schema defines nodes, undirected edges, robots, tasks and a mission time limit. Length is in metres,
speed in metres per second, energy in watt-hours and time in seconds. Hazard indices are ordinal values in the
closed interval from zero to one. The validator checks identifiers and references across fields. Planner results
contain assignments, unassigned tasks and the input digest. Safety clearance is always null.

## Uncertainty and replay

The recourse request adds uncertain edge identifiers, battery scales and an event budget. Its result records
the common commitment and outcomes under each enumerated scenario. World requests instead contain ordered
movement, inspection and closure events. World results record the resulting states.

## Evaluation and export

Paired evaluations report coverage, time and energy for each method under the same realization and the
perfect-information coverage bound. The bake index maps relative document names to SHA-256 digests. The API
returns 404 for unknown names and 503 when an indexed document is unavailable. TypeScript types are generated
from the OpenAPI components and their referenced schemas.
