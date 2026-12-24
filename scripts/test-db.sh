#!/usr/bin/env bash
# Runs the migrations against a throwaway local PostgreSQL with a minimal
# stand-in for Supabase's auth schema and roles, then runs tests/db.sql.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
DATA="$(mktemp -d)"
RUN=()
if [ "$(id -u)" = "0" ]; then
  # PostgreSQL refuses to run as root; use an unprivileged account if present.
  U="${PGTEST_USER:-$(getent passwd 1000 | cut -d: -f1)}"
  chown -R "$U" "$DATA"; RUN=(runuser -u "$U" --)
fi
PORT="${PGPORT_TEST:-54329}"
SOCK="$DATA"
cleanup() { "${RUN[@]}" "$PGBIN/pg_ctl" -D "$DATA/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DATA"; }
trap cleanup EXIT
"${RUN[@]}" "$PGBIN/initdb" -D "$DATA/db" -A trust -U postgres >/dev/null
"${RUN[@]}" "$PGBIN/pg_ctl" -D "$DATA/db" -o "-p $PORT -k $SOCK -c listen_addresses=''" -w start >/dev/null
PSQL=(psql -h "$SOCK" -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -q -X)
"${PSQL[@]}" -f "$ROOT/tests/db-supabase-stub.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do "${PSQL[@]}" -f "$f"; done
# the Foküs migration must be safe to run again
"${PSQL[@]}" -f "$ROOT/supabase/migrations/20261224000000_fokus.sql" 2>/dev/null
"${PSQL[@]}" -o /dev/null -f "$ROOT/tests/db.sql"
echo "DB tests passed"
