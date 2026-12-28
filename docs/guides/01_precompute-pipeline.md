# Export synthetic missions

Run `python data-pipeline/bake_minescout.py --output <empty-directory>` to generate the six authored cases.
The destination must be new or empty. Compare the committed export with the current producers using
`python scripts/check_minescout_bake.py`. Each document is bound to the index by its SHA-256 digest.

See the [pipeline architecture](../architecture/05_precompute-pipeline.md) for the stages and their outputs.
