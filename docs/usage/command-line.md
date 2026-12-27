# Command line planning

From the repository root, run `python data-pipeline/minescout_cli.py evaluate data/examples/recourse-request.json` to compare methods on the same synthetic uncertainty set. Use `recourse` with the same request to obtain the full scenario assignments. For `greedy` and `auction`, supply the nested `mission` object as a separate JSON file.

The command prints JSON to standard output. Invalid input or an unreadable file produces a diagnostic on standard error and exit code 2. Redirect output to an appropriate location if you need to retain it.

The input and result schemas are listed in the [contract catalog](../contracts/catalog.md). The exact recourse solver accepts at most six tasks and three robots. The evaluation oracle accepts at most five tasks. Results describe synthetic planning assumptions and provide no safety clearance or vehicle commands.

Run `python data-pipeline/minescout_cli.py simulate docs/contracts/examples/world-request.json` to replay ordered moves, inspections and closure observations. The result includes the state after every event. Event order is supplied by the caller and has no global clock semantics. A move checks connectivity and resource limits, while an inspection requires the robot to be at the task node. The model excludes continuous flight and collision dynamics.
