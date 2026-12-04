# Historical comparison: commit-pinned production bundles, same rig, same cells, interleaved by build, two rounds.
cd /home/user/crix
O=docs/evidence/perf-0/raw/history
for round in 1 2; do
  for pair in "ab834f0 4174" "7bd6e6f 4175" "dc7d9ea 4176" "d3925da 4177" "head 4173"; do
    set -- $pair
    node tests/diag-perf0.mjs --base=http://localhost:$2/ --cfg=A --work=fire,idle --ticks=300 --out=$O --tag=$1-round$round | grep -v "^env"
    case $1 in dc7d9ea|d3925da|head) node tests/diag-perf0.mjs --base=http://localhost:$2/ --cfg=B --work=fire --ticks=300 --out=$O --tag=$1-round$round | grep -v "^env\|^PERF";; esac
  done
done
