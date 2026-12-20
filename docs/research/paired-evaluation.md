# Paired synthetic evaluation

Run from the repository root with `python -m pipeline.minescout.evaluation data/examples/recourse-request.json` after adding `data-pipeline` to `PYTHONPATH`.

The evaluator applies identical closure and battery scenarios to the greedy, auction and recourse methods. It reports covered priority, summed robot time and energy for each scenario. The independent exhaustive allocation oracle searches task orders and robot assignments on inputs of at most five tasks and three robots. It uses the same risk-weighted route cost and incoming-edge tie rule as the planners. Its per-scenario perfect information makes it an upper bound for covered priority, not a deployable policy.

The committed example is an authored development fixture. Its results are reproducible but provide no independent holdout, field validation, statistical significance or evidence of superiority. The recourse solver fixes task ordering after the protected commitment, so it can fall below the oracle. Time and energy should be compared alongside coverage because leaving tasks unassigned can reduce both.

For a confirmatory study, freeze the policies and metrics before obtaining independent scenarios. Pair all methods on the same scenarios, record failures and resource use, and report coverage differences and uncertainty by independent scenario. Keep any sealed holdout separate from development. Mine operation or safety claims require separate independent engineering evidence.
