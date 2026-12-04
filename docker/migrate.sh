#!/bin/sh
# One-shot migration and integrity verification step for docker-compose.yml (ADR0026 D4).
# Runs on both fresh and existing databases:
# - Fresh database: verifies manifest, applies ordered migrations atomically, records checksums.
# - Existing verified legacy database: validates schema state, baselines history without data loss,
#   and applies any newer pending migrations.
# - Already-migrated database: verifies recorded checksums and applies only new pending migrations.
# - Tampered, ambiguous, or partially migrated database: fails safely without modifying data.
set -eu
: "${DATABASE_URL_UNPOOLED:?DATABASE_URL_UNPOOLED is required}"
cd /srv/lintel
python3 db/cli.py migrate
python3 scripts/verify_migration_checksums.py --check-db --json
