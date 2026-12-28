# Synthetic export pipeline

The CPU engine validates mission references and resource bounds before planning. The greedy policy processes tasks
in priority order. The auction compares feasible marginal bids. The bounded recourse solver evaluates a common
commitment over the declared uncertainty set.

The paired evaluator compares all policies on the same realized scenarios and computes a perfect-information oracle.
The exporter writes requests, both baseline results, recourse results and paired evaluations for six authored missions.
The digest index identifies the exact bytes of each document.

Run `python data-pipeline/bake_minescout.py --output <empty-directory>` to export. Run
`python scripts/check_minescout_bake.py` to verify the committed tree. The website build emits these verified
documents as static assets. The optional API reads only indexed documents.
