# B2-R9: the balance table from the matrix JSON (ti.mjs). usage: python3 balance.py matrix.json > balance.md
import json, sys
rows = json.load(open(sys.argv[1]))
conds = [c for c in ['ORIG', 'R8', 'R9', 'R9NA', 'R9NG'] if any(c in r for r in rows)]
name = {'ORIG': 'original', 'R8': 'R8 bounded', 'R9': 'R9 intent', 'R9NA': 'R9, stick steers (no anchor)', 'R9NG': 'R9, no target gate'}
print('# B2-R9 targeting matrix (staged, killable; the real input paths)\n')
print('Headings in degrees relative to the first lock\'s direction (0); the pivoted group sits at the scenario\'s angle.')
print('"served" = locks actionable at the launch (all locks in the original); "maxDev" = the widest pellet from the committed heading.\n')
tot = {c: [0, 0, 0] for c in conds}
for r in rows:
    print(f"## {r['id']}: {r['name']}\n")
    print('| condition | owner | heading at the press | cone at the release | committed | locks | served | directed / fan | maxDev | damage | kills | contacts | transitions |')
    print('|---|---|---|---|---|---|---|---|---|---|---|---|---|')
    for c in conds:
        x = r.get(c)
        if not x: continue
        if 'err' in x: print(f"| {name[c]} | ERR {x['err'][:60]} |"); continue
        print(f"| {name[c]} | {x.get('intent') or '-'} | {x.get('h0') if x.get('h0') is not None else '-'} | {x['coneAtRelease']} | {x['committed']} | {x['locks']} | {x['actionable']} | {x['directed']} / {x['fan']} | {x['maxDevDeg']} | {x['effDamage']} | {x['kills']} | {x['contacts']} | {x.get('trans') or ''} |")
        tot[c][0] += x['effDamage']; tot[c][1] += x['kills']; tot[c][2] = max(tot[c][2], x['maxDevDeg'])
    print()
print('## Totals over every scenario\n')
print('| condition | damage | kills | widest pellet |')
print('|---|---|---|---|')
for c in conds: print(f"| {name[c]} | {tot[c][0]} | {tot[c][1]} | {tot[c][2]} |")
