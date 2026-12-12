#!/bin/bash
cd /home/user/crix
S=/tmp/claude-0/s/070818585972/scratchpad; R=docs/evidence/efi-2/raw; O=$S/w5-ab6
t() { echo "== $1 $(date -u +%T) load $(cut -d' ' -f1-3 /proc/loadavg)"; }
run() { echo "##### $*"; node tests/exp/suite-mutant.mjs "$@" 2>&1 | grep -E "^(rep |      FAIL|REFUSED|Error)"; }
t "AB6 arcgrenade room-sweep repair"
{
run --suite=tests/smoke-arcgrenade.mjs --mutants=none --reps=5 --out=$O/new-none
run --suite=tests/smoke-arcgrenade.mjs --mutants=sweep-skips-nades --out=$O/new-mutant
run --suite=tests/_ab-arcgrenade-old.mjs --mutants=sweep-skips-nades --out=$O/old-mutant
echo "##### forced throw after the sweep (the false failure made deterministic): repaired check vs what the old one counted"
run --suite=tests/_ab-arcgrenade-forcethrow.mjs --mutants=none --reps=2 --out=$O/forcethrow
for d in $O/forcethrow; do grep -h -E "room sweep|room change sweeps|PROBE" $d/*.txt | cut -c1-400; done
echo AB6-DONE
} > $R/w5/ab6-arcgrenade-room-sweep.txt 2>&1; echo "rc=$?"
t "V3 impact validation on the merged 2-run map"
node tests/impact/validate.mjs --json=$R/w6/validate.json > $R/w6/validate.txt 2>&1; echo "rc=$?"
t "CHAIN8 DONE"
