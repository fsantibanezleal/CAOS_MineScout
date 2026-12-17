# Measured resources and supported workloads

## Local device snapshot

The local development machine was inspected on 2026-12-15. It has an NVIDIA GeForce RTX 4070 with 8 GB of VRAM and 47.7 GiB of system memory. At the time of inspection, less than 1 GB remained free on the project volume. This is an environment snapshot, not a benchmark of MineScout.

NVIDIA's Isaac Sim 6.2 workstation setup lists an RTX 4080-class GPU with 16 GB VRAM, 32 GB RAM, 50 GB available storage, and a supported Ubuntu environment. The local GPU and project-volume headroom do not meet that stated baseline; Isaac Sim has not been installed or run here. See [NVIDIA's setup guidance](https://docs.nvidia.com/learning/physical-ai/getting-started-with-isaac-sim/latest/building-and-importing-robots-in-isaac-sim/01-getting-around-isaac-sim.html).

The NVIDIA Cosmos NIM support matrix lists Cosmos 3 generation at 79 GiB per device and Cosmos Transfer 2.5 on Hopper GPUs with 80 GB. These configurations exceed the local 8 GB VRAM. No Cosmos inference or video generation is claimed. See the [official support matrix](https://docs.nvidia.com/nim/cosmos/3.0.0/support-matrix.html).

## Implemented CPU bounds

The mission input contract allows up to 500 nodes, 2,000 edges, 20 robots, and 200 tasks. These are validation ceilings, not evidence that the planner meets an operational latency target at those bounds. No full-scale timing or memory campaign has been completed.

The exact finite-uncertainty solver has stricter bounds: at most six tasks, three robots, eight uncertain edges, four battery scales, and 128 scenarios. These bounds limit exhaustive enumeration and are enforced in code. The default synthetic graph is far smaller than either ceiling.

The web build and unit suites run locally on CPU. The product does not need Isaac Sim, Cosmos, Blender, or CUDA for the implemented planner methods. This is a software development claim only; it does not imply a simulated or physical mine system has been validated.

## Planned performance campaign

The TDD specifies workloads of 20/100/500 nodes, 40/400/2,000 edges, 2/10/20 robots, and 10/100/200 tasks. A provisional target is under two seconds and 512 MiB at the maximum supported graph on CPU, measured after one warm-up over ten repetitions. This target has not been measured and is not a current result.
