#!/bin/bash
cd /home/user/crix
S=/tmp/claude-0/s/070818585972/scratchpad; R=docs/evidence/efi-2/raw; O=$S/w5-ab7
t() { echo "== $1 $(date -u +%T) load $(cut -d' ' -f1-3 /proc/loadavg)"; }
run() { echo "##### $*"; node tests/exp/suite-mutant.mjs "$@" 2>&1 | grep -E "^(rep |      FAIL|REFUSED|Error)"; }
t "AB7 arcgrenade room-sweep repair v2 (after review §8)"
{
run --suite=tests/smoke-arcgrenade.mjs --mutants=none --reps=5 --out=$O/new-none
run --suite=tests/smoke-arcgrenade.mjs --mutants=sweep-skips-nades,sweep-spawns-residual --out=$O/new-mutants
run --suite=tests/_ab-arcgrenade-old.mjs --mutants=sweep-spawns-residual --out=$O/old-residual
run --suite=$S/ab7-v1.mjs --mutants=sweep-spawns-residual --out=$O/v1-residual
echo "##### forced throw by the live wave Captain right after the sweep (legitimate): v2 must PASS"
run --suite=tests/_ab-arcgrenade-forcethrow.mjs --mutants=none --reps=2 --out=$O/forcethrow
grep -h "PROBE" $O/forcethrow/*.txt | cut -c1-400
echo AB7-DONE
} > $R/w5/ab7-arcgrenade-room-sweep-v2.txt 2>&1; echo "rc=$?"
t "CHAIN9 DONE"
