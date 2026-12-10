#!/bin/bash
# Interleaved HEAD / feaca08 repeats. Each server is started by node directly (PID owned) and stopped after its block.
OUT=$1; REPS=$2; shift 2
S=/tmp/claude-0/s/070818585972/scratchpad
serve() { cd $1; node node_modules/vite/bin/vite.js --port 5173 --strictPort > $OUT/vite-$2.log 2>&1 & VP=$!;
  for i in $(seq 1 30); do curl -s -o /dev/null http://localhost:5173/ && break; sleep 1; done
  kill -0 $VP || { echo "vite $2 failed" >> $OUT/summary.txt; exit 1; }
  echo "[$2] HUD hudtext mentions: $(curl -s http://localhost:5173/src/systems/HUD.js | grep -c hudtext)" >> $OUT/summary.txt; }
block() { # $1 dir $2 tag $3 rep
  serve $1 $2
  for p in 1 2; do (cd $1; node $S/arcsweep-probe.mjs) >> $OUT/probe-$2.txt 2>&1; done
  for s in "$@"; do :; done
  for s in $SUITES; do t0=$(date +%s); (cd $1; node tests/$s.mjs) > $OUT/$2-$s-$3.txt 2>&1; rc=$?
    echo "$2 rep$3 $s rc=$rc $(( $(date +%s)-t0 ))s $(grep -E '^(PASS|FAIL)' $OUT/$2-$s-$3.txt | tail -1 | cut -c1-140)" >> $OUT/summary.txt; done
  kill $VP; while kill -0 $VP 2>/dev/null; do sleep 0.5; done; sleep 1; }
SUITES="$*"
for r in $(seq 1 $REPS); do
  if [ $((r % 2)) -eq 1 ]; then block /home/user/crix head $r; block $S/wt-base base $r;
  else block $S/wt-base base $r; block /home/user/crix head $r; fi
done
echo DONE >> $OUT/summary.txt
