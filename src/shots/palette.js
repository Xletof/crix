// F1 — THE COLOURS OF FIRE. [rim, deep, hue, light, core] per weapon, and the light it lays on the floor.
//
// Green stays the troopers' and red stays danger: the troopers' green is the shipped one brought down from pure #00ff00, so
// its white core reads as heat again. The special weapons keep the colour the game gave them (nemesisWeapons.js), painted
// as their own colour rather than multiplied over green. The hero's five charge colours and gold are the approved ones.
import { R2_PAL, R2_GOLD } from '../systems/b2R2Art.js';

const int = (h) => parseInt(h.slice(1), 16);
const mix = (a, b, t) => [16, 8, 0].reduce((o, s) => o | Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t) << s, 0);
const P = (...c) => c.map(int);
const hero = (p) => { const [core, body, rim, trail] = [p.core, p.body, p.rim, p.trail].map(int); return [mix(rim, 0x0a0410, 0.42), mix(rim, trail, 0.35), body, mix(body, core, 0.62), 0xffffff]; };

export const PALETTE = {
  trooper: P('#07351c', '#169c40', '#3cf460', '#c2ffae', '#fcfff6'),
  needle: P('#063c3a', '#0c9474', '#26f0b0', '#a6ffe0', '#f4fffb'),
  scatter: P('#541a06', '#b8430c', '#ff7d24', '#ffc985', '#fff6e2'),
  flak: P('#523606', '#b0800e', '#ffca2a', '#fff094', '#fffce8'),
  lance: P('#0a2e56', '#1470bc', '#36b8ff', '#aeeeff', '#f6feff'),
  repeater: P('#24480a', '#589418', '#a4ea30', '#e4ff94', '#fcffea'),
  captain: P('#121f66', '#2646cc', '#4f80ff', '#b8d2ff', '#f8fbff'),
  returned: P('#500612', '#b41226', '#ff2f3c', '#ffa294', '#fff4ee'),
};
R2_PAL.forEach((p, i) => { PALETTE[`hero${i}`] = hero(p); });
PALETTE.herog = hero(R2_GOLD);
// the Super is plasma, not flame: the shipped slug's own hard red and rose (PAL.boltRed*), and a core that is simply white
PALETTE.super = P('#5c0410', '#d00c20', '#ff2a36', '#ffa6ac', '#ffffff');
PALETTE.mirror = P('#3a0610', '#7a0c1c', '#b81626', '#e05a66', '#ffc0c6');       // its image in the deck

// a pod's missile: steel with a burning tail; the pod itself: steel, a yellow band and a red lamp
PALETTE.missile = P('#0c1018', '#ff8a24', '#4d5868', '#b4c0cc', '#fff2c0');
PALETTE.pod = P('#0c1018', '#3a4452', '#ffca2a', '#8a98a8', '#ff3a2a');
