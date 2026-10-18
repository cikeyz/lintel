#!/bin/sh
# Lintel container entrypoint (ADR0026 D4). Production must supply
# SESSION_SECRET and IP_HASH_SALT from the environment. Outside production
# (the local docker-compose demo) missing values are generated for this
# container run only: never printed, never written to disk, and every session
# ends when the container restarts.
set -eu
if [ -z "${SESSION_SECRET:-}" ] || [ -z "${IP_HASH_SALT:-}" ]; then
  if [ "${NODE_ENV:-}" = "production" ]; then
    echo "[lintel] SESSION_SECRET and IP_HASH_SALT are required when NODE_ENV=production" >&2
    exit 1
  fi
  if [ -z "${SESSION_SECRET:-}" ]; then
    SESSION_SECRET="$(node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")"
    export SESSION_SECRET
  fi
  if [ -z "${IP_HASH_SALT:-}" ]; then
    IP_HASH_SALT="$(node -e "process.stdout.write(require('node:crypto').randomBytes(16).toString('hex'))")"
    export IP_HASH_SALT
  fi
  echo "[lintel] generated an ephemeral SESSION_SECRET and IP_HASH_SALT for this container run (demo only)"
fi
exec "$@"
