#!/usr/bin/env bash
# Applies every migration to a throwaway Postgres and runs the database tests.
# Needs only Postgres 15+ binaries (initdb, pg_ctl, psql) on PATH, no Docker
# and no Supabase project.
#
#   supabase/tests/local/run.sh
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
data="$(mktemp -d)"
port="${PGPORT_TEST:-54329}"

cleanup() { pg_ctl -D "$data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$data"; }
trap cleanup EXIT

initdb -D "$data" -U postgres --auth=trust >/dev/null
pg_ctl -D "$data" -o "-p $port -k $data -c listen_addresses=''" -l "$data/log" -w start >/dev/null

run() { psql -h "$data" -p "$port" -U postgres -d postgres -v ON_ERROR_STOP=1 -q -X "$@"; }

run -f "$here/supabase-stub.sql"
for migration in "$root"/migrations/*.sql; do
  echo "apply  $(basename "$migration")"
  run -f "$migration"
done
for test in "$root"/tests/*.sql; do
  echo "test   $(basename "$test")"
  run -o /dev/null -f "$test"
done
echo "All database tests passed."
