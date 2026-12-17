# MineScout documentation

MineScout is an openly documented research prototype for rehearsing underground aerial inspection assignments on synthetic network graphs.

## Product documents

- [System Design Document](design/SDD.md): product scope, architecture, methods, evidence and release limits.
- [Test Design Document](design/TDD.md): contract, planner, property, integration and acceptance checks.
- [Research dossier](research/problem-and-evidence.md): cited problem evidence, current NVIDIA tool roles and local hardware constraints.
- [Input schema](contracts/schemas/minescout-input.schema.json) and [result schema](contracts/schemas/minescout-result.schema.json): versioned software interfaces.

The published prototype uses synthetic data and CPU-only planning. It does not connect to robots, interpret mine sensors, certify safety or authorize personnel re-entry. Read the evidence boundary in the SDD before applying any result.
