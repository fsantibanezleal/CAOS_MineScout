# Prospective synthetic paired study

The [protocol](study-protocol.json) fixes 24 generated missions, seeds 948200 through 948223, the paired primary metric and bootstrap settings. Each mission has four nodes, two robots and three tasks. The generator draws edge lengths, hazard indices, robot resources and task properties from declared discrete distributions. Two edges and a battery scale define a finite uncertainty set. The study compares the minimum covered priority across that set for each method. Scenarios within one mission are dependent, so the interval resamples whole missions.

The original protocol was committed before execution. The [original protocol](study-protocol-original.json) and [initial evidence](../evidence/synthetic-study-initial.json) remain available. After inspecting the first results, an administrative amendment normalized source hashes across Git line endings. The methods, seeds, metric and sampling rules were unchanged. The [portable evidence](../evidence/synthetic-study.json) has identical mission results and comparisons. This rerun supplies no new independent observations.

## Results and limits

Relative to greedy, recourse improved worst-scenario covered priority on 4 missions and tied on 20. The mean paired difference was 0.375 priority units with a percentile bootstrap interval of 0.083 to 0.750. Relative to auction, it improved on 3 missions and tied on 21. The mean was 0.292 with an interval of 0 to 0.625. Neither comparison had a loss in this particular sample. Full scenario metrics and the perfect-information oracle are retained for each mission.

The generator and seed range are public. These results are synthetic and do not establish field performance, novelty or general superiority. The oracle permits scenario-specific decisions with perfect information and is an upper bound under the same route model. Time and energy can decrease simply because fewer tasks are assigned. A separate independently sourced study and review are needed for operational claims.

Run `python data-pipeline/run_study.py` to reproduce the portable evidence. The command refuses changes to the frozen policy and study sources. A changed study requires a new protocol and a separate evidence record.
