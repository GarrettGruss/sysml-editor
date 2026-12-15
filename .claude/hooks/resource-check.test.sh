#!/usr/bin/env bash
# Verifies the acceptance criteria of issue #697. Uses a temp XDG_CACHE_HOME.
H="$(cd "$(dirname "$0")" && pwd)/resource-check.sh"
fail=0
ok() { echo "PASS: $1"; }
bad() { echo "FAIL: $1"; fail=1; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
run() { XDG_CACHE_HOME="$T/c" "$H" </dev/null; }

# 1 idle, default thresholds
export RESOURCE_THRESHOLD=100
out=$(run); rc=$?
[[ -z $out && $rc -eq 0 ]] && ok "no output, exit 0 when below threshold" || bad "idle: rc=$rc out=$out"
unset RESOURCE_THRESHOLD

# 2 threshold=1 gives valid JSON
rm -rf "$T/c"
out=$(RESOURCE_THRESHOLD=1 run); rc=$?
echo "  $out"
echo "$out" | python3 -c 'import json,sys;d=json.load(sys.stdin)["hookSpecificOutput"];assert d["hookEventName"]=="PreToolUse" and d["additionalContext"].startswith("Resource warning (>1%")' \
  && [[ $rc -eq 0 ]] && ok "THRESHOLD=1 emits valid additionalContext, exit 0" || bad "threshold=1"

# 3 cache hit: fast, mtime unchanged
m1=$(stat -c %Y.%y "$T/c/system-usage.txt"); s=$(date +%s%N)
RESOURCE_THRESHOLD=1 run >/dev/null; e=$(( ($(date +%s%N)-s)/1000000 ))
m2=$(stat -c %Y.%y "$T/c/system-usage.txt")
[[ $m1 == "$m2" && $e -lt 400 ]] && ok "cache hit: mtime unchanged, ${e} ms" || bad "cache hit ($e ms, $m1 vs $m2)"

# 4 ten concurrent with stale cache -> one regeneration, no partial reads
touch -d '10 minutes ago' "$T/c/system-usage.txt"
rm -f "$T/cnt"; : > "$T/outs"
for i in $(seq 10); do
  ( RESOURCE_THRESHOLD=1 RESOURCE_DEBUG_COUNT="$T/cnt" run > "$T/o$i" ) &
done; wait
n=$(wc -l < "$T/cnt"); good=0
for i in $(seq 10); do python3 -c 'import json,sys;json.load(open(sys.argv[1]))' "$T/o$i" 2>/dev/null && good=$((good+1)); done
[[ $n -eq 1 && $good -eq 10 ]] && ok "10 concurrent: 1 regeneration, 10 valid outputs" || bad "concurrent: regenerations=$n valid=$good"

# 5 missing/unwritable cache dir
out=$(XDG_CACHE_HOME=/proc/nope/x "$H" </dev/null); rc=$?
[[ $rc -eq 0 ]] && ok "unwritable cache dir: exit 0" || bad "unwritable rc=$rc"
mkdir -p "$T/ro"; chmod 500 "$T/ro"
out=$(XDG_CACHE_HOME="$T/ro/sub" "$H" </dev/null); rc=$?
[[ $rc -eq 0 ]] && ok "readonly parent: exit 0" || bad "readonly rc=$rc"
exit $fail
