#!/bin/bash
cd /home/user/crix
S=/tmp/claude-0/s/070818585972/scratchpad; R=docs/evidence/efi-2/raw; O=$S/w5-ab9
t() { echo "== $1 $(date -u +%T) load $(cut -d' ' -f1-3 /proc/loadavg)"; }
run() { echo "##### $*"; node tests/exp/suite-mutant.mjs "$@" 2>&1 | grep -E "^(rep |      FAIL|REFUSED|Error)"; }
t "AB9 arcgrenade room-sweep v2.2 (ticks) and the bystander-first order (review 3)"
{
echo "##### v2.2 suite on the game: must PASS"
run --suite=tests/smoke-arcgrenade.mjs --mutants=none --reps=5 --out=$O/new-none
echo "##### v2.2 suite on the three contract mutants: must FAIL"
run --suite=tests/smoke-arcgrenade.mjs --mutants=sweep-skips-nades,sweep-spawns-residual,sweep-defers-residual --out=$O/new-mutants
echo "##### bystander-first fixture (wave Captain's grenade listed first), v2.2: game PASS, residual mutants FAIL"
run --suite=tests/_ab-arcgrenade-bystanderfirst.mjs --mutants=none,sweep-spawns-residual,sweep-defers-residual --reps=2 --out=$O/bf-new
echo "##### bystander-first fixture, v2 (20d7c3a): expected to PASS the residual mutants (the AB7 escape, made deterministic)"
run --suite=$S/ab9-v2-bystanderfirst.mjs --mutants=sweep-spawns-residual,sweep-defers-residual --reps=2 --out=$O/bf-v2
grep -h "PROBE" $O/bf-new/*.txt $O/bf-v2/*.txt | sort | uniq -c
echo AB9-DONE
} > $R/w5/ab9-arcgrenade-room-sweep-v2-2.txt 2>&1; echo "rc=$?"
t "CHAIN11 DONE"
