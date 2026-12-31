"""COUNT. A launch trailer that can only count. The numbers stand on the deck; what they count is set over the picture, and is true."""
from edit import *
from devlog import title
UP = ['HEAVY ROUNDS', 'RAPID LOADER', 'LIGHT FRAME', 'EXTRA THRUSTER', 'QUICK CHARGE', 'OVERCHARGE', 'ARMOR PLATING', 'FIELD MEDIC', 'GLASS CANNON', 'SIEGE STANCE', 'LIGHTWEIGHT RIG', 'HAIR TRIGGER', 'MOMENTUM', 'LAST RESORT', 'BLOOD PACT']
def cut(E):
    cy = E.pick(0.845, 0.715); big = E.pick(8, 7); num = E.pick(38, 44); lo = E.pick(0.915, 0.825)
    say = lambda t, at, n, **k: E.text(t, at, n, y=k.pop('y', cy), cell=k.pop('cell', big), wrap=k.pop('wrap', E.pick(0.94, 0.86)), **k)
    land = lambda at, amp=16: (E.shake(at, amp, 14), E.punch(at, 0.04, 10))
    # 1
    a = E.shot('T01', 288, 0, name='one'); land(a + 96, 22); E.white(a + 96, 5, amt=0.5); say('BOUNTY HUNTER', a + 144, 144, how='slam', out=0); land(a + 144)
    # 2
    a = E.shot('G02', 288, 196, phone=True, name='two'); land(a)
    if E.tall: E.dim(a, 60, 0.45, 1, 14); E.text('2', a, 60, x=0.5, y=0.41, cell=num, how='slam', out=5); E.text('THUMBS', a + 24, 36, x=0.5, y=0.61, cell=big + 2, how='slam', out=5)
    else: E.text('2', a, 288, x=0.165, y=0.5, cell=num, how='slam', out=0); E.text('THUMBS', a + 24, 264, x=0.835, y=0.5, cell=big, how='slam', out=0)
    E.shake(a + 24, 14)
    # 3, 2, 1
    a = E.shot('T03', 312, 0, name='three'); land(a); say('LIVES', a + 24, 144, how='slam', out=0); E.shake(a + 24, 12)
    say('LIVES', a + 168, 72, how='cut', out=0); say('LIFE', a + 240, 72, how='cut', out=0)
    for k in (168, 240): E.impact(a + k, 2); E.shake(a + k, 26, 20); E.white(a + k + 2, 6, (255, 70, 40), 0.5)
    # 4: the number stands still and the ship changes under it
    f = E.now
    for i, (t, w) in enumerate([('T4A', 'HANGAR BAY'), ('T4B', 'REACTOR JUNCTION'), ('T4C', 'DETENTION BLOCK'), ('T4D', "VADER'S CHAMBER")]):
        a = E.shot(t, 48, 4, name=['four', 'four2', 'four3', 'four4'][i]); land(a, 14)
        E.text(w, a, 48, y=cy + E.pick(0.085, 0.055), cell=E.pick(4, 4), how='type', per=0.6, out=0, color=STEEL if i < 3 else RED)
    say('ARENAS', f + 12, 180, how='slam', out=0)
    # 5
    a = E.shot('T05', 264, 0, name='five', map=lambda k: k if k < 150 else 150 if k < 164 else k - 14); land(a, 18); say('PELLETS', a + 36, 100, how='slam', out=5, y=E.pick(cy, lo)); E.shake(a + 36, 12); E.impact(a + 150, 3); E.punch(a + 150, 0.10, 16); E.grey(a + 153, 11, 1.0, 1, 1); E.impact(a + 164, 2); E.shake(a + 164, 40, 30); E.punch(a + 164, 0.12, 20)
    # 6, 5, 4, 3, 2, 1, 0
    a = E.shot('T06', 366, 0, name='six'); land(a); say('KINDS OF TROOPER', a + 24, 168 + 90 - 24, how='slam', out=0, y=lo); E.shake(a + 24, 12); say('KIND OF TROOPER', a + 282, 24, how='cut', out=0, y=lo); say('KINDS OF TROOPER', a + 306, 60, how='cut', out=0, y=lo)
    for i in range(6): E.punch(a + 186 + 24 * i, 0.035, 9); E.shake(a + 186 + 24 * i, 12, 10)
    # and one more
    E.flat(66, (0, 0, 0), name='hush')
    a = E.shot('T07', 300, 0, name='vader'); land(a + 96, 26); say('VADER', a + 144, 96, how='slam', out=5, color=RED, y=lo); E.shake(a + 144, 22, 20); E.shake(a + 262, 26, 20)
    f = E.now
    for i, (t, src, n) in enumerate([('T81', 8, 72), ('T82', 14, 72), ('T83', 30, 72), ('T84', 16, 72)]):
        a = E.shot(t, n, src, name=f'back{i}', wipe='slide' if i else None, wn=8, dir=(-1, 0) if not E.tall else (0, -1)); E.punch(a, 0.04, 10); say(f'SECTOR {5 * i + 5}', a + 4, n - 4, how='slam' if not i else 'cut', out=0, color=RED if i else PALE, y=lo)
    E.text('HE COMES BACK.', f + 72, 216, y=lo - E.pick(0.085, 0.05), cell=E.pick(4, 4), out=0)
    # 15
    a = E.shot('T94', 132, 20, name='fifteen'); E.dim(a, 132, 0.45, 1, 1); land(a, 24); E.text('15', a, 132, y=E.pick(0.42, 0.40), cell=num, how='slam', out=0); say('UPGRADES', a + 24, 18, how='slam', out=0)
    for i, w in enumerate(UP): say(w, a + 42 + 6 * i, 6, how='cut', out=0, color=GOLD if i % 2 else PALE)
    # nobody knows
    a = E.shot('T92', 72, 22, name='how'); say('HOW MANY SECTORS?', a, 72, how='type', per=1.6, out=0)
    M = [('T93', 34, 24), ('T91', 60, 24), ('C33', 44, 24), ('T05', 148, 24), ('T82', 40, 24), ('T94', 60, 18), ('C04', E.pick(78, 58), 18), ('T84', 60, 18), ('T91', 228, 18), ('C12', 14, 12), ('T83', 60, 12), ('T93', 52, 12), ('C34', 150, 12), ('T92', 58, 12), ('C01', 224, 12), ('C15', 20, 12), ('C06', 60, 12)]; f = E.now
    for i, (t, src, n) in enumerate(M): a = E.shot(t, n, src, name='rush' if not i else None); E.punch(a, 0.05, 8); E.shake(a, 8, 8)
    n = E.now - f; say('WE LOST COUNT.', f + 24, 84, how='slam', out=0); E.shake(f + 24, 18)
    t = f + 120; c = 7
    while t < E.now: d = 12 if t < f + 192 else 6; E.text(str(c) if t < E.now - 30 else '???', t, min(d, E.now - t), y=0.48, cell=num, how='cut', out=0, alpha=0.92); c = min(999, int(c * 1.55) + 1); t += d
    # the name
    a = E.shot('T95', 384, 0, name='name'); E.white(a, 10, amt=0.9); w = E.pick(0.62, 0.90); y = E.pick(0.40, 0.36)
    for i, q in enumerate([(0, 0.302), (0.302, 0.617), (0.617, 0.706), (0.706, 1.0)]):
        k0 = a + 48 + 24 * i; E.logo('crix-logo1', k0, a + 384 - k0, w, y=y, cut=q, pose=lambda k: dict(scale=1 + 0.5 * (1 - ease['out'](clamp(k / 5))) if k < 5 else 1, white=clamp(1 - (k - 1) / 8))); E.shake(k0, 22, 14); E.punch(k0, 0.03, 8)
    E.logo('crix-a', a + 168, 216, w * 0.78, y=y + E.pick(0.225, 0.085), pose=lambda k: dict(alpha=clamp(k / 10)))
    # and nought
    E.flat(36, (0, 0, 0), name='hush2')
    a = E.shot('T96', 156, 0, name='zero'); say('0 LIVES', a + 36, 120, how='rise', out=0, y=E.pick(0.90, 0.755))
    E.flat(48, (0, 0, 0), name='end')
