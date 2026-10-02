# 05-api - API Reference

Human-readable API reference for the single application. Planned documents: an
endpoint inventory, the error model, the authentication and scope matrix, and
request and response examples, all mirroring `contracts/openapi.yaml`. The wire
authority stays in `contracts/` (YAML for humans, Zod for runtime validation);
this layer explains that contract for reviewers, testers, and the defense. The
contract is additive within a version; renames, removals, and retypes are a
version bump, never an edit in place.
