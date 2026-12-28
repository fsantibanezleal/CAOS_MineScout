# Use a synthetic mission

Prepare a JSON document conforming to `docs/contracts/schemas/minescout-input.schema.json`.
The validator also checks unique identifiers, finite values and references between nodes, edges, robots and tasks.
Lengths use metres, speed uses metres per second, time uses seconds and energy uses watt-hours.

Run `python data-pipeline/minescout_cli.py greedy <mission.json>` or select auction.
For bounded uncertainty, use the recourse request schema and the recourse command.
The output describes synthetic assignments and carries no safety clearance. Do not include mine telemetry or
sensitive site maps in public files.
