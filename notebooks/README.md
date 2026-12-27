# MineScout notebooks

Four lessons in each language cover graph access, priority planning, auction assignment and bounded recourse.
The notebooks use the Python CPU producers and synthetic inputs. They do not use mine telemetry or certify
operational safety.

The pinned runtime is in `requirements.txt`. The two language trees share the paths listed in
`coverage.json`. Run the static checks in `scripts/check_notebooks.py` and
`scripts/check_notebook_depth.py`. The local execution gate is `scripts/run_notebooks.py`.
