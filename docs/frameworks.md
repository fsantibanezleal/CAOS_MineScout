# Runtime and framework choices

The CPU planner uses Python standard-library heaps, hashing and JSON. The browser implementation uses TypeScript
and React on the shared CAOS shell. The workbench computes locally and the static build includes the verified
synthetic exports. No GPU runtime is required.

NVIDIA Isaac Sim and Cosmos have distinct simulation and world-model roles. The documented workstation has
8 GB of GPU memory, below the cited workstation and model profiles. Neither tool was run. See the
[research dossier](research/problem-and-evidence.md) for sources and limits.
