#!/usr/bin/env bash
# Start, check or stop the portfolio's dev server for verification.
#
#   serve.sh up      reuse a healthy server on the port, or start one (and remember its pid)
#   serve.sh status  doctor: is the server on the port this app, and answering?
#   serve.sh down    stop the server ONLY if this script started it
#
# PORT defaults to 3000 (package.json's `dev` script pins it). Next refuses a
# second `next dev` in the same checkout, so a running server is reused, never
# doubled; driving it is read-only (the site keeps no server-side state).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
PORT="${PORT:-3000}"
URL="http://localhost:$PORT/"
STATE="$ROOT/.verify"
PIDFILE="$STATE/server.pid"
LOG="$STATE/server.log"
MARK="Software engineer, third year" # from <title>, set in app/layout.tsx via app/content.ts

healthy() { curl -fsS --max-time 20 "$URL" 2>/dev/null | grep -q "$MARK"; }

case "${1:-status}" in
  status)
    owner=$(lsof -nP -iTCP:"$PORT" -sTCP:LISTEN -t 2>/dev/null | head -1 || true)
    if [ -z "$owner" ]; then echo "DOWN: nothing listening on :$PORT"; exit 1; fi
    cwd=$(lsof -a -p "$owner" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p' | head -1)
    started="no"; [ -f "$PIDFILE" ] && [ "$(cat "$PIDFILE")" != "" ] && started="yes (pid $(cat "$PIDFILE"))"
    if healthy; then
      echo "OK: :$PORT serves the portfolio (listener pid $owner, cwd $cwd; started by serve.sh: $started)"
    else
      echo "WRONG: :$PORT is held by pid $owner (cwd $cwd) but does not serve the portfolio"; exit 2
    fi ;;
  up)
    mkdir -p "$STATE"
    if healthy; then echo "REUSING: portfolio already served on :$PORT"; exit 0; fi
    if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN -t >/dev/null 2>&1; then
      echo "BLOCKED: :$PORT is taken by something else; set PORT or free it"; exit 2
    fi
    (cd "$ROOT" && nohup npx next dev -p "$PORT" >"$LOG" 2>&1 & echo $! >"$PIDFILE")
    for _ in $(seq 1 90); do
      if healthy; then echo "STARTED: pid $(cat "$PIDFILE") on :$PORT (log $LOG)"; exit 0; fi
      sleep 1
    done
    echo "TIMEOUT: server did not answer; see $LOG"; exit 3 ;;
  down)
    if [ ! -f "$PIDFILE" ]; then echo "NOTHING TO STOP: serve.sh did not start a server (left any running one alone)"; exit 0; fi
    pid=$(cat "$PIDFILE")
    # Kill the process group we started (npx -> next -> workers), nothing else.
    pkill -TERM -P "$pid" 2>/dev/null || true
    kill -TERM "$pid" 2>/dev/null || true
    rm -f "$PIDFILE"
    echo "STOPPED: pid $pid" ;;
  *) echo "usage: serve.sh up|status|down"; exit 64 ;;
esac
