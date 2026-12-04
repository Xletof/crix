cd /home/user/crix
O=docs/evidence/perf-0/raw
node tests/diag-perf0.mjs --cfg=A,B,C,D,E --work=idle,fire,dense,super --ticks=300 --out=$O/ladder --tag=head
node tests/diag-perf0.mjs --cfg=A,E --work=melee,boss,move --ticks=300 --out=$O/ladder --tag=head
