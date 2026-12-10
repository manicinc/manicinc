#!/usr/bin/env bash
# TEMPORARY build-stall diagnostics. Removed before the final head.
set -uo pipefail
VARIANT="${DIAG_VARIANT:-baseline}"
LIMIT="${DIAG_LIMIT:-330}"
DUMPS="${DIAG_DUMPS:-100 130 160 220}"
ROOT="$PWD"
mkdir -p "$ROOT/diag-reports"
export NEXT_TELEMETRY_DISABLED=1
export DIAG_VARIANT="$VARIANT"
export DIAG_DIR="$ROOT"
export NODE_OPTIONS="--max-old-space-size=6144 --report-on-signal --report-signal=SIGUSR2 --report-directory=$ROOT/diag-reports"

ARGS="--debug"
[ "$VARIANT" = "turbopack" ] && ARGS="--debug --turbopack"

echo "DIAG variant=$VARIANT args=$ARGS node=$(node -v) cpus=$(nproc) mem=$(free -m | awk '/Mem:/{print $2}')MB"
START=$SECONDS
npx next build $ARGS > >(tee "$ROOT/diag-build.log") 2>&1 &
BPID=$!

node_pids() {
  for p in /proc/[0-9]*; do
    pid="${p#/proc/}"
    exe="$(readlink "$p/exe" 2>/dev/null)" || continue
    case "$exe" in */node) ;; *) continue ;; esac
    grep -qa 'report-on-signal' "$p/environ" 2>/dev/null || continue
    echo "$pid"
  done
}

dump() {
  echo "::group::DIAG dump variant=$VARIANT at $((SECONDS-START))s"
  echo "--- processes by cpu"
  ps -eo pid,ppid,pcpu,pmem,rss,etimes,nlwp,args --sort=-pcpu | cut -c1-220 | head -12
  echo "--- threads by cpu"
  top -H -b -n 1 -w 180 2>/dev/null | sed -n '7,30p'
  echo "--- progress tail"
  tail -n 12 "$ROOT/diag-progress.log" 2>/dev/null | cut -c1-600
  echo "--- heartbeat tail (event loop alive when recent); now=$(date +%s)"
  tail -n 4 "$ROOT/diag-heartbeat.log" 2>/dev/null
  echo "--- trace summary"
  node "$ROOT/scripts/diag-report.js" trace "$ROOT/.next/trace" 2>&1 | cut -c1-300 | tail -n 45
  before="$(ls "$ROOT/diag-reports" 2>/dev/null | wc -l)"
  for pid in $(node_pids); do
    echo "signal USR2 -> $pid: $(tr '\0' ' ' < /proc/$pid/cmdline 2>/dev/null | cut -c1-160)"
    kill -USR2 "$pid" 2>/dev/null || true
  done
  sleep 5
  for f in $(ls -t "$ROOT/diag-reports" 2>/dev/null | head -n $(( $(ls "$ROOT/diag-reports" | wc -l) - before ))); do
    node "$ROOT/scripts/diag-report.js" report "$ROOT/diag-reports/$f" 2>&1 | cut -c1-400
  done
  if [ "${1:-}" = "gdb" ] && command -v gdb >/dev/null 2>&1; then
    top_pid="$(ps -eo pid,pcpu,comm --sort=-pcpu | awk '$3 ~ /node|next/ {print $1; exit}')"
    if [ -n "$top_pid" ]; then
      echo "--- gdb native stacks of pid $top_pid"
      sudo timeout 60 gdb -p "$top_pid" -batch -ex "set pagination off" -ex "thread apply all bt 22" 2>&1 | grep -v '^\[New LWP\|^warning\|^Reading\|^Loaded' | cut -c1-260 | head -n 260
    fi
  fi
  echo "::endgroup::"
}

done_dumps=""
last=""
while kill -0 "$BPID" 2>/dev/null; do
  el=$((SECONDS-START))
  for t in $DUMPS; do
    case " $done_dumps " in *" $t "*) continue ;; esac
    if [ "$el" -ge "$t" ]; then
      done_dumps="$done_dumps $t"
      last="$t"
      if [ "$t" = "$(echo $DUMPS | awk '{print $NF}')" ]; then dump gdb; else dump; fi
    fi
  done
  if [ "$el" -ge "$LIMIT" ]; then
    echo "DIAG RESULT variant=$VARIANT STALLED: still running after ${el}s, killing"
    for pid in $(node_pids); do kill -KILL "$pid" 2>/dev/null || true; done
    kill -KILL "$BPID" 2>/dev/null || true
    exit 1
  fi
  sleep 3
done
wait "$BPID"
rc=$?
echo "DIAG RESULT variant=$VARIANT build exit=$rc after $((SECONDS-START))s"
echo "--- trace summary (final)"
node "$ROOT/scripts/diag-report.js" trace "$ROOT/.next/trace" 2>&1 | cut -c1-300 | tail -n 30
exit "$rc"
