# Lintel Model Render Provenance

Date:2026-10-13. Source: ../erd.dbml, ../erd-draft.md and ../../01-requirements/use-cases.md. Tool: Graphviz dot2.42.4, observed in this executor. Run `python scripts/render_models.py` from the repository root. The generator writes DOT and SVG, and parses the SVG/XML outputs. This is not migration or UAT evidence.

Chen:25 domain entities plus derived repair-history view, no infra; logical:30 tables plus3 derived views, all live columns/FKs; use-case source/render and editable drawio live in01-requirements. Every sheet has title/date/status/legend. Exports are committed graded-document artifacts, not software build output.
