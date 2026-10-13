# Schema/G1 Authoring Evidence - 2026-10-13

Base: PM branch746baeb (draft PR3), itself on freshly fetched main230d76c. This run checks the authored tree, not applied PostgreSQL or an application.

Executed commands:

- python -m unittest discover -s scripts -p 'test_check_baseline.py' -v:7 tests pass, including missing FK/type/nullability/catalog and missing requirement/owner negative cases.
- python scripts/check_baseline.py --evidence docs/07-testing/evidence/2026-10-13-schema-authoring/validation.json:30 tables(25 domain/5 infra),293 fields,68 FKs,195 catalog entries,25 FR rows; zero consistency/link errors.129 live BRs include128 linked rules and one Won't-scope policy(BR-MNT-05). Functional Must effort14.5/31.5=46.03percent.
- python scripts/render_models.py:SVG/XML parsed; logical30 tables/3views, Chen25 entities+repair view/54 domain FK relationships,8 use cases+4fragments,2C4 views and damage flow rendered.
- git diff --check:clean. git diff --numstat -- docs/reference:no output, frozen pack unchanged.

Tooling observed:Python3.12.14, Graphviz2.42.4. Node24.19.0 is the current executor; it is not claimed as Node22 defense validation. Bun and psql are not present in this executor. Application/PG16 acceptance and G1 independent review remain pending; test-plan.md specifies those later checks.

The diagrams have committed DOT/native drawio sources and title/date/legend. These exports are documentation evidence, not a live UI demo. No secrets, dumps or private evidence objects are captured.

SR-34 adds canonical damage-source and once-billed allocation guards. Model/catalog consistency and diagrams are rerun on the dedicated schema branch; no PostgreSQL enforcement claim is added.
