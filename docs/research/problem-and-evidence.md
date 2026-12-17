# Research dossier: MineScout

Reviewed 2026-12-15. Product scope: scenario rehearsal and mission-planning research for autonomous aerial inspection after underground mine blasting. It is not an operational dispatch, mine safety certification, gas clearance or life-safety decision system.

## Problem evidence

Blasting can leave unstable ground and lingering explosive gases. Nordström et al. report a field demonstration at a potash mine about 40 minutes after a blast at 700 m depth, including gas monitoring, visual inspection, LiDAR reconstruction and change detection. Their paper discusses flight endurance and rough rubble as operational constraints. Dahlquist et al. describe a three-agent underground deployment, including an auction-based task allocator and risk-aware route costs, and report seven inspection tasks over 143.7 m. These papers demonstrate specific research systems; they do not validate MineScout or establish universally safe operation.

A 2026 *Scientific Reports* paper proposes charging-aware, two-stage assignment and path planning for continuous inspection in underground tunnels. It makes charging replenishment explicit for longer missions. MineScout does not model charging stations or continuous inspection; the paper is comparison context, not validation of this implementation.

MSHA recorded 31 US mining fatalities in FY2024, across mining sectors. This is broad context, not a causal estimate of robot addressability. NIOSH's 2024 fatality page labels 12 of 28 fatalities as powered haulage; powered haulage is outside MineScout's post-blast inspection scope. These figures must not be used to imply that MineScout prevents fatalities.

## Application and users

Mine planning and robotics teams need a reproducible way to compare candidate post-blast inspection assignments under uncertain closures, robot battery, task priority, communication loss and terrain traversal. Roles: mine safety / ventilation engineer defines no-entry zones and required checks; robotics engineer configures platform and mission capabilities; shift planner reviews task coverage and time; researcher evaluates methods against declared synthetic scenarios.

## Method ladder

1. Classical baseline: deterministic shortest feasible path with reserve-battery checks; greedy nearest feasible task allocation.
2. Published comparison: auction-based task assignment with risk-aware route costs, as described by Dahlquist et al. The CPU implementation now offers a deterministic sequential single-item auction on the product's small undirected graph. It is an algorithmic adaptation only; it does not implement the paper's mesh communication, behavior trees, onboard autonomy, reactive operator interface or deployed 3-D navigation stack. Feasibility and cross-language parity tests pass on the committed synthetic fixture. No published-performance replication or method comparison is claimed.
3. Beyond-state-of-the-art research hypothesis: budgeted common-commitment allocation with exact scenario-specific recourse over finite closure and battery-scale perturbations. It chooses one protected task/robot assignment feasible in every scenario, then optimally assigns remaining tasks under each realized scenario for a fixed priority order. Current execution is bounded to six tasks, three robots, eight uncertain edges and 128 generated scenarios. It is not established novelty or superiority. Falsify a claimed advantage if a matched exact or greedy control dominates declared worst-case priority coverage, mission duration, energy or feasibility.

The workbench exposes deterministic priority-greedy, sequential-auction and bounded recourse methods. The recourse method enumerates a common commitment and exact scenario-specific assignments on the stated finite set. A matched evaluation against independent exhaustive oracles, paired baselines and independent review remains open. No performance comparison has been run.

## Data and validation

Initial cases are authored synthetic graph fixtures with explicit units, stable identifiers, edge length, traversal speed, hazard score, closure probability, robot battery and reserve, tasks with priority/dwell, and mission time limit. No mine site, worker, telemetry, robot log or operational map is included. Do not treat synthetic graph safety scores as calibrated risk. Future real-data admission requires lawful owner permission, redaction, provenance and separation of mine-specific access/security information.

Oracles: Dijkstra shortest-path cost on tiny graphs; exhaustive task assignment on tiny instances; independent path-energy arithmetic; invariants that closed edges are never traversed, reserve is honored, tasks are not double-assigned, and all output IDs resolve. Robust-method evaluation requires fixed seeds and paired scenario samples, coverage of task priority, feasible mission completion, total time/energy, worst-case uncovered priority and runtime. No efficacy claim absent field validation.

## NVIDIA tool landscape and device fit

The Physical AI tool roles are distinct. Isaac Sim is a physics-based robotics simulator; Isaac Lab supports robot learning and policy evaluation on simulated tasks; Omniverse Replicator can author synthetic sensor data. Cosmos world foundation models generate or transform video/world content and can provide controlled visual variation. These tools could support a later, separately scoped study of route-obstruction scenarios and perception robustness. They cannot establish surveyed mine geometry, gas readings, rock stability, robot dynamics or safe re-entry, and visual similarity alone is not validation.

NVIDIA's current Isaac Sim 6.2 learning setup lists a minimum GeForce RTX 4080 with 16 GB VRAM, 32 GB RAM and a 50 GB SSD. This device has an RTX 4070 with 8 GB VRAM, 47.7 GiB installed RAM and 0.6 GiB free on the project drive when checked on 2026-12-15. The GPU is below the listed workstation minimum, and available disk is far below the listed storage. Isaac Sim is deferred; Isaac Lab is not attempted. The requirements are platform/version-specific, and the linked tutorial's installation path is Ubuntu x86_64.

NVIDIA's Cosmos 3.0.0 NIM documentation specifies GPU, VRAM and host-memory floors by model/profile in its support matrix. Cosmos3 Generator's 8B nano profile requires at least 79 GiB per device; Cosmos Transfer 2.5 requires Hopper-or-later and at least 80 GB GPU or unified memory. The local 8 GB Ada GPU does not meet either profile. Predict2.5 documents Ada-or-later compute capability but lists validated NIM configurations on much larger GPUs; no local inference support or performance is inferred for this device. The current Cosmos3 prerequisites do not specify one universal disk floor; model and deployment artifacts must be budgeted per profile. The recorded free disk is insufficient for a GPU model trial regardless. No Cosmos inference, rendering benchmark or simulator run was attempted. NVIDIA describes Transfer as a controllable visual transformation stage grounded in structured simulation inputs; this is synthetic appearance generation and does not itself supply physical ground truth or validate mine scenes.

Blender remains a potential general-purpose offline scene tool, but it is not required for the graph planner and no rendering performance is claimed. No scene or model is included.

## Primary and credible sources

- Nordström et al. (2025), *Safety Inspections and Gas Monitoring in Hazardous Mining Areas Shortly After Blasting Using Autonomous UAVs*, Journal of Field Robotics. https://doi.org/10.1002/rob.22500
- Dahlquist et al. (2025), *Deployment of an Aerial Multi-agent System for Automated Task Execution in Large-scale Underground Mining Environments*. https://arxiv.org/abs/2501.10262
- *Task allocation and path planning for multi-robot inspection in mines considering charging* (2026), *Scientific Reports*. https://doi.org/10.1038/s41598-026-65759-z
- MSHA, *Mine Safety and Health At a Glance*, FY2024 table. https://www.msha.gov/sites/default/files/Data_Reports/Charts/FY2024-MSHA-ataGlance-1-31-2025.pdf
- NIOSH Mining, 2024 fatality counts by accident class. https://wwwn.cdc.gov/niosh-mining/MMWC/Fatality/Count
- NVIDIA, Isaac Sim 6.2 workstation setup (accessed 2026-12-15). https://docs.nvidia.com/learning/physical-ai/getting-started-with-isaac-sim/latest/building-and-importing-robots-in-isaac-sim/01-getting-around-isaac-sim.html
- NVIDIA, Cosmos NIM prerequisites (current docs, accessed 2026-12-15). https://docs.nvidia.com/nim/cosmos/latest/prerequisites.html
- NVIDIA, Cosmos NIM support matrix (current docs, accessed 2026-12-15). https://docs.nvidia.com/nim/cosmos/3.0.0/support-matrix.html
- NVIDIA, Isaac Lab documentation. https://developer.nvidia.com/isaac/lab
- NVIDIA, Omniverse Replicator documentation. https://docs.omniverse.nvidia.com/extensions/latest/ext_replicator.html
- NVIDIA, Cosmos 3 technical report. https://research.nvidia.com/labs/cosmos-lab/cosmos3/technical-report.pdf
- Joshi and Bhide (2026), *Scale Synthetic Data and Physical AI Reasoning with NVIDIA Cosmos World Foundation Models*. https://developer.nvidia.com/blog/scale-synthetic-data-and-physical-ai-reasoning-with-nvidia-cosmos-world-foundation-models
- NVIDIA, Cosmos/Physical AI platform. https://www.nvidia.com/en-us/ai/cosmos/

## Decisions and uncertainty

Selected problem: post-blast underground aerial inspection mission rehearsal. Candidate falsification: no admissible public/synthetic graph scenarios and no operationally interpretable metrics; or the baseline cannot produce auditable assignments without implying site safety. Open: independent field validation/data rights, requirements for Chilean mine use, deployment DNS and product-domain availability. This application remains research decision support until field partners and safety authorities validate it.
