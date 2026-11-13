# Contributing

ProjectGraph v0.1 prioritizes portable Markdown and a real editable graph. Read the [README](README.md), [scope](docs/PRODUCT_SPEC.md), and [AGENTS.md](AGENTS.md) before changing behavior.

Bug fixes within accepted scope can proceed through normal review. Feature proposals should explain the user problem, affected criteria and format, and tests. Keep deferred integrations and animation out of v0.1 unless the owner explicitly changes scope. Use [the change template](templates/CHANGE_REQUEST.template.md) for a material scope decision.

Implementation contributions must include relevant actual test results and a handoff update. Preserve source/evidence bindings; do not regenerate unrelated narrative or rewrite applied evidence to obtain passing status. Use synthetic data only in clearly named test fixtures.

The implementation will document exact tool versions and setup commands once selected and tested. This specification-only pack intentionally does not claim that `npm ci` already has a runnable app to install. See [the development contract](docs/ARCHITECTURE.md).

Review pull requests for behavior and evidence, not just screenshots. Any claimed native OS support needs a native smoke record. The owner will settle repository licensing before an open-source product publication.
