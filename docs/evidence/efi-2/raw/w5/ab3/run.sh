#!/bin/bash
# EFI-2 W5 A/B, third batch (after the worker restart killed w5-ab2): each arm on a private tree copy, identity-checked :5173
cd /home/user/crix
S=/tmp/claude-0/s/070818585972/scratchpad; O=$S/w5-ab3
run() { echo "##### $*"; node tests/exp/suite-mutant.mjs "$@" 2>&1 | grep -E "^(rep |      FAIL|REFUSED|Error)"; }
run --suite=tests/smoke-captain-closeout.mjs --mutants=none --out=$O/closeout-pinned
run --suite=$S/diag/closeout-unpinned.mjs --mutants=none --out=$O/closeout-unpinned
run --suite=tests/smoke-champion-placement.mjs --mutants=none,champion-slot-early --out=$O/champion-placement
run --suite=tests/smoke-restart.mjs --mutants=none --out=$O/restart-none
for m in stale-enemy-hit double-enemy-died stale-medal-text; do run --suite=tests/smoke-restart.mjs --mutants=none --inpage=$m --out=$O/restart-$m; done
echo DONE
