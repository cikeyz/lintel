# Database URL Adapter Evidence - 2026-10-17

Branch fix/ck-db-url-adapter from main edfe51d. Executor: Debian 13 aarch64,
Python 3, PostgreSQL 16.15 from the PGDG apt repository on 127.0.0.1:5432
with local trust authentication. Docker is not available, so the
container-only DatabaseBehaviorTests class is not rerun here. The URLs below
name local scratch databases without a password; the mapping tests use a
synthetic example.test URL. No real connection string is recorded.

## Defect

db/pg.py placed DATABASE_URL_UNPOOLED in PGDATABASE. libpq expands a URI only
when it is passed as a connection argument; from PGDATABASE it is a literal
database name, so psql ignored the host, port, user, password and query
parameters and fell back to the local socket. Every URL-mode command failed.

## Fix

db/pg.py now splits the URL into PGHOST, PGPORT, PGUSER, PGPASSWORD,
PGDATABASE and the libpq variables for the supported query parameters
(sslmode, sslrootcert, sslcert, sslkey, sslcrl, sslnegotiation,
channel_binding, connect_timeout, options, target_session_attrs, gssencmode,
requiressl). application_name is replaced by the adapter's PGAPPNAME. Inherited
PG target variables are cleared first so the URL is the only target. An
unsupported parameter or a non-postgres URL fails with a message that does not
repeat the URL. The password stays out of the psql argument list.

## Files

| File | Command and observation |
|---|---|
| [cli-before-fix.txt](cli-before-fix.txt) | Old adapter: `cli.py counts` over a valid local URL fails; plain psql shows PGDATABASE does not carry the host |
| [red-before-fix.txt](red-before-fix.txt) | New tests against the old adapter: 2 failures, 3 errors |
| [green-after-fix.txt](green-after-fix.txt) | TC-NFR-MAIN-005-PG-01..06 pass, including the live psql case |
| [cli-over-url.txt](cli-over-url.txt) | Fresh database over the URL: migrate 001-014, seeds 001-004, verify core 12/12 and care 23/23, zero mismatches |
| [contract-tests-over-url.txt](contract-tests-over-url.txt) | DatabaseContractTests (TC-FR-001-PG16-01, TC-FR-006-PG16-01) pass over the URL on a core1205 database |

## Limits

Not exercised: TLS, channel binding or a password against a remote server, a
pooled endpoint, multi-host failover, and the container-only behavior suite.
The `database` argument still selects a scratch name only in container mode;
URL mode always targets the URL's database.
