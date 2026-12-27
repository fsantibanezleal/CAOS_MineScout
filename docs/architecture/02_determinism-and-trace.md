# Determinism and replay

The planner sorts task and robot identifiers and uses stable route tie breaks. A result includes the input digest and
algorithm identifier. Identical inputs and seeds produce identical output. The symbolic world simulator applies events
in caller order and records each resulting state. It has no shared clock or continuous flight dynamics.

The export index records the SHA-256 digest of each document. The producer refuses to overwrite a nonempty output
directory. The bake check regenerates documents in memory and compares their bytes with the committed export.
