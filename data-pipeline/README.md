# Offline mission engine

Run the CPU planner with `python data-pipeline/minescout_cli.py greedy data/examples/linear-drift.json`.
The CLI also accepts auction, recourse, evaluate and simulate operations with their respective contracts.

Export the six authored missions to an empty directory with `python data-pipeline/bake_minescout.py --output <directory>`.
The index binds every document to a SHA-256 digest. Validate the committed export with
`python scripts/check_minescout_bake.py`. The planner and exporter use the Python standard library.
The [pipeline architecture](../docs/architecture/05_precompute-pipeline.md) describes the stages.
