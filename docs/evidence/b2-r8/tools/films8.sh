#!/bin/bash
# B2-R8 targeting films: consecutive 60 fps frames at dpr 2 with the &b2pd=2 overlay, original vs bounded (b2tb=1)
cd /tmp/claude-0/-home-user-crix/ba42f3b2-6497-510c-b515-9798bd1bce79/scratchpad/r8
export CRIX_URL=http://localhost:5175/
run() { [ -f "fr/$1/report.json" ] && { echo "skip $1"; return; }; rm -rf "fr/$1"; timeout 1500 node p8film.mjs "fr/$1" "${@:2}" > "fr/$1.log" 2>&1; echo "$1 exit $?"; }
for s in pivotMove pivotDrag behindDrag sweep crowdRealHold; do
  run $s-orig $s --ov --n=36 --dpr=2
  run $s-bnd $s --ov --n=36 --dpr=2 --flags=b2tb=1
done
echo FILMS-DONE
