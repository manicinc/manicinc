#!/usr/bin/env bash
# TEMPORARY build-stall diagnostics. Removed before the final head.
set -uo pipefail
VARIANT="${DIAG_VARIANT:-baseline}"
LIMIT="${DIAG_LIMIT:-240}"
DUMPS="${DIAG_DUMPS:-80 190}"
ROOT="$PWD"
mkdir -p "$ROOT/diag-reports"
export NEXT_TELEMETRY_DISABLED=1
export DIAG_VARIANT="$VARIANT"
export DIAG_DIR="$ROOT"
export NODE_OPTIONS="--max-old-space-size=6144 --report-on-signal --report-signal=SIGUSR2 --report-directory=$ROOT/diag-reports"

ARGS="--debug"
node scripts/diag-patch.js "$VARIANT" || exit 3
git --no-pager diff --stat | tail -n 3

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
  echo "--- modules still building (age, identifier)"
  for af in "$ROOT"/diag-active-*.log; do [ -f "$af" ] && { echo "[$af]"; sed 's#/home/runner/work/manicinc/manicinc/##g; s#node_modules/next/dist/build/webpack/loaders/##g' "$af" | cut -c1-500; }; done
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
    hot="$(ps -eLo pid,tid,pcpu,comm --sort=-pcpu | awk '$4 ~ /libuv|tokio|node|next/ {print $1" "$2; exit}')"
    top_pid="${hot%% *}"; top_tid="${hot##* }"
    if [ -n "$top_pid" ]; then
      echo "--- gdb native stack of pid $top_pid hot thread $top_tid"
      sudo timeout 90 gdb -p "$top_pid" -batch -ex "set pagination off" -ex "thread apply all bt 45" > "$ROOT/diag-gdb.txt" 2>&1
      awk -v t="LWP $top_tid)" 'index($0, t) {p=1} p {print} p && /^$/ {exit}' "$ROOT/diag-gdb.txt" | cut -c1-300
      echo "--- gdb output size: $(wc -l < "$ROOT/diag-gdb.txt") lines; errors:"
      grep -i "ptrace\|No such\|not permitted\|error" "$ROOT/diag-gdb.txt" | head -n 5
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
