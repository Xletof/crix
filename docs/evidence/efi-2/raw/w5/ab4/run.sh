#!/bin/bash
# EFI-2 W5 A/B, batch 4: the repaired captain-closeout (step-FX check counts step roles only), its mutants, and the
# old file against the corrected trace-sticks mutant. Each arm on a private tree copy, identity-checked :5173.
cd /home/user/crix
S=/tmp/claude-0/s/070818585972/scratchpad; O=$S/w5-ab4
run() { echo "##### $*"; node tests/exp/suite-mutant.mjs "$@" 2>&1 | grep -E "^(rep |      FAIL|REFUSED|Error)"; }
run --suite=tests/smoke-captain-closeout.mjs --mutants=none --reps=3 --out=$O/closeout-repaired-none
run --suite=tests/smoke-captain-closeout.mjs --mutants=nade-tick-half,captain-trace-sticks --out=$O/closeout-repaired-mutants
run --suite=tests/_ab-captain-closeout-old.mjs --mutants=none,captain-trace-sticks --out=$O/closeout-old
echo DONE
