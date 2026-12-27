# Synthetic paired studies

## Current all-order search

The [second protocol](study-protocol-v2.json) was committed before its results were computed. It fixes 24 new generated missions, seeds 949400 through 949423, the paired primary metric, and bootstrap settings. Each mission has four nodes, two robots and three tasks. The generator draws edge lengths, hazard indices, robot resources and task properties from declared discrete distributions. Two uncertain edges and a battery scale define a finite uncertainty set. The comparison uses the minimum covered priority across the set for each method. The resampling unit is the whole mission because its scenarios are dependent.

The [current evidence](../evidence/synthetic-study-v2.json) records three wins, 21 ties and no losses against greedy. The paired mean is 0.2083 priority units with a percentile bootstrap interval of 0 to 0.5. Against auction it records one win, 23 ties and no losses, with a mean of 0.125 and interval of 0 to 0.375. Both intervals include zero. These results do not establish superiority, novelty, field performance or operational safety. Time and energy may decrease because fewer tasks are assigned.

Run `python data-pipeline/run_study.py` to reproduce the current evidence. The runner refuses source drift. A changed method requires a new protocol and separate evidence.

The [original second protocol](study-protocol-v2-original.json) preserves the source hash recorded before execution. A subsequent administrative amendment removed an unused import and updated that hash. Re-execution produced identical mission results. The pre-amendment evidence remains in commit `60c15a4`.

## Historical restricted search

The [first protocol](study-protocol.json), [original protocol](study-protocol-original.json), [initial evidence](../evidence/synthetic-study-initial.json) and [portable evidence](../evidence/synthetic-study.json) remain preserved. The first implementation searched assignments in a fixed priority order and could fail when a task was unreachable. Its results do not validate the corrected all-order search. To reproduce the historical run, use the source at commit ca72e1f and its corresponding protocol. The later line-ending amendment changed no policies, seeds or metrics.

The perfect-information oracle considers all task orders under the same route cost model. Both studies use authored synthetic distributions and public seeds. Independent field evidence and operational review remain absent.
