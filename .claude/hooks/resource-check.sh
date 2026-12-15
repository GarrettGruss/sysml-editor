#!/usr/bin/env bash
# PreToolUse hook (matcher Bash): warn, never block, when CPU/memory/disk use
# is above RESOURCE_THRESHOLD percent. Result is cached; see issue #697.
# Env: RESOURCE_THRESHOLD (80), RESOURCE_MAX_AGE (60 s), RESOURCE_DEBUG_COUNT (file; one line per regeneration).
THRESHOLD=${RESOURCE_THRESHOLD:-80}
MAX_AGE=${RESOURCE_MAX_AGE:-60}
DIR=${XDG_CACHE_HOME:-$HOME/.cache}
CACHE="$DIR/system-usage.txt"

fresh() {
  local m
  m=$(stat -c %Y "$CACHE" 2>/dev/null) || return 1
  (( $(date +%s) - m < MAX_AGE ))
}

sample() {
  local msg="" a b c d e f g h
  read -r _ a b c d e f g h _ < /proc/stat; t1=$((a+b+c+d+e+f+g+h)); i_1=$((d+e))
  sleep 0.5
  read -r _ a b c d e f g h _ < /proc/stat; t2=$((a+b+c+d+e+f+g+h)); i_2=$((d+e))
  if (( t2 > t1 )); then
    pct=$(( 100 * ((t2 - t1) - (i_2 - i_1)) / (t2 - t1) ))
    (( pct > THRESHOLD )) && msg+="CPU ${pct}%, "
  fi
  local mt ma
  mt=$(awk '/^MemTotal:/{print $2}' /proc/meminfo)
  ma=$(awk '/^MemAvailable:/{print $2}' /proc/meminfo)
  if [[ -n $mt && -n $ma ]] && (( mt > 0 )); then
    pct=$(( 100 * (mt - ma) / mt ))
    (( pct > THRESHOLD )) && msg+="Memory ${pct}%, "
  fi
  local path
  for path in / "$HOME"; do
    pct=$(df -P "$path" 2>/dev/null | awk 'NR==2{gsub("%","",$5);print $5}')
    [[ $pct =~ ^[0-9]+$ ]] && (( pct > THRESHOLD )) && msg+="Disk $path ${pct}%, "
  done
  msg=${msg%, }
  if [[ -n $msg ]]; then
    printf 'Resource warning (>%s%%, sampled %s): %s' "$THRESHOLD" "$(date +%H:%M:%S)" "$msg"
  fi
}

regenerate() {
  mkdir -p "$DIR" 2>/dev/null || return 0
  (
    flock -w 5 9 || exit 0
    fresh && exit 0
    tmp=$(mktemp "$DIR/.system-usage.XXXXXX") || exit 0
    sample > "$tmp" && mv -f "$tmp" "$CACHE" || { rm -f "$tmp"; exit 0; }
    [[ -n $RESOURCE_DEBUG_COUNT ]] && echo x >> "$RESOURCE_DEBUG_COUNT"
  ) 9>>"$DIR/system-usage.lock" 2>/dev/null
  return 0
}

cat >/dev/null 2>&1 || true   # drain hook stdin
fresh || regenerate
text=$(cat "$CACHE" 2>/dev/null) || exit 0
if [[ -n $text ]]; then
  text=${text//\\/\\\\}; text=${text//\"/\\\"}
  printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","additionalContext":"%s"}}\n' "$text"
fi
exit 0
