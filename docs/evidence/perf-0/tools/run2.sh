cd /home/user/crix
O=docs/evidence/perf-0/raw
echo "### variability (same build, same cell x3, cpu x1)"
node tests/diag-perf0.mjs --cfg=A,E --work=fire --ticks=300 --rep=3 --out=$O/variance --tag=x1
echo "### variability (cpu x4)"
node tests/diag-perf0.mjs --cfg=A,E --work=fire --ticks=300 --rep=2 --cpu=4 --out=$O/variance --tag=x4
echo "### raster isolation (E fire, render-only hides)"
for h in add hud room gfx particles world; do node tests/diag-perf0.mjs --cfg=E --work=fire --ticks=300 --hide=$h --out=$O/isolation --tag=hide-$h | grep -v "^PERF\|^env"; done
echo "### realtime rAF"
node tests/diag-perf0.mjs --cfg=A,B,E --work=fire --ticks=450 --rt --out=$O/realtime --tag=rt
echo "### lifecycle"
node tests/diag-perf0.mjs --cfg=A,E --work=restart --ticks=720 --out=$O/lifecycle --tag=head
node tests/diag-perf0.mjs --cfg=E --work=soak --ticks=2400 --out=$O/lifecycle --tag=head
