#!/bin/sh
# One-shot migration step for docker-compose.yml (ADR0025 D4). db/cli.py migrate
# applies the whole ordered chain to an EMPTY public schema and refuses an
# existing one (db/README.md), so a database that already has tables is left
# as it is and this step succeeds without writing. It never resets anything.
set -eu
: "${DATABASE_URL_UNPOOLED:?DATABASE_URL_UNPOOLED is required}"
cd /srv/lintel
tables="$(python3 -c "import sys; sys.path.insert(0, 'db'); import pg; print(pg.sql(\"SELECT count(*) FROM pg_tables WHERE schemaname='public';\"))")"
if [ "$tables" = "0" ]; then
  python3 db/cli.py migrate
else
  echo "{\"migrate\": \"skipped\", \"reason\": \"public schema already has $tables tables\"}"
fi
