# Source citation title behavior

Status: planned. The sample executive dataset's source claims must point to dated, authoritative public sources. Validation must refuse a malformed or uncited source entry.

| ID | statement | gate |
|---|---|---|
| SC-001 | WHEN a research claim is presented, THE application SHALL link it to a named public source with an HTTPS URL and date. | `tests/test_executive_sources.py::test_adversarial_uncited_claim_is_refused` |
