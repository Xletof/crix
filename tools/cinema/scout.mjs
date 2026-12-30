// Stills, fast: look at a build or a take before spending minutes on filming it.
// usage: node tools/cinema/scout.mjs --out=DIR [--ref=HEAD] [--flags=...] [--room=hangar] [--shot=probe] [--take=hero] [--stills=0,20] [--size=1080x1920] [--game]
import { set, film, strike } from './crew.mjs';
import { join } from 'node:path';
import { LOOK } from './builds.mjs';
const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d, has = (k) => process.argv.includes(`--${k}`);
const [w, h] = opt('size', '1080x1920').split('x').map(Number), ref = opt('ref', 'HEAD'), take = opt('take', 'hero'), f = opt('flags', ''), flags = LOOK[f] ?? f;
const { page, info } = await set({ ref, flags: `${flags}${opt('room', '') ? `&room=${opt('room')}` : ''}` });
console.log(JSON.stringify(info));
const t = Date.now(), r = await film(page, { shot: opt('shot', 'probe'), take, view: { kind: has('game') ? 'game' : 'cine', w, h, ss: +opt('ss', 1) }, out: join(opt('out', '/tmp/scout'), opt('name', `${ref.slice(0, 7)}-${f.slice(0, 12) || 'default'}-${opt('room', '')}-${take}`)), stills: opt('stills', '30').split(',').map(Number) });
console.log(JSON.stringify(r).slice(0, 600), `${Date.now() - t} ms`); await strike(); process.exit(0);
