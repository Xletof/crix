#!/bin/bash
cd /home/user/crix
S=/tmp/claude-0/s/070818585972/scratchpad; R=docs/evidence/efi-2/raw; O=$S/w5-ab8
t() { echo "== $1 $(date -u +%T) load $(cut -d' ' -f1-3 /proc/loadavg)"; }
run() { echo "##### $*"; node tests/exp/suite-mutant.mjs "$@" 2>&1 | grep -E "^(rep |      FAIL|REFUSED|Error)"; }
t "AB8 arcgrenade room-sweep repair v2.1 (after AB7)"
{
run --suite=tests/smoke-arcgrenade.mjs --mutants=none --reps=5 --out=$O/new-none
run --suite=tests/smoke-arcgrenade.mjs --mutants=sweep-skips-nades,sweep-spawns-residual,sweep-defers-residual --out=$O/new-mutants
run --suite=$S/ab8-v2.mjs --mutants=sweep-spawns-residual,sweep-defers-residual --out=$O/v2-residuals
run --suite=tests/_ab-arcgrenade-old.mjs --mutants=sweep-defers-residual --out=$O/old-defers
echo "##### forced throw by the live wave Captain right after the sweep (legitimate): v2 must PASS"
run --suite=tests/_ab-arcgrenade-forcethrow.mjs --mutants=none --reps=2 --out=$O/forcethrow
grep -h "PROBE" $O/forcethrow/*.txt | cut -c1-400
echo AB8-DONE
} > $R/w5/ab8-arcgrenade-room-sweep-v2-1.txt 2>&1; echo "rc=$?"
t "CHAIN10 DONE"
