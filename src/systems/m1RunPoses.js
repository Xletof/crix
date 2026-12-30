// M1 — HOW HE MOVES (`&motion=m1`): the run, the stance and the dash as poses, laid into five views.
//
// WHAT WAS WRONG. The approved walk is six frames of a standing man swapping his feet: the knees never bend, and in profile
// the far boot is painted pointing backwards, so his feet face away from each other. While he shoots the game holds ONE
// frame for the whole burst, legs included: running and firing, he slid over the deck like a chess piece. And this is a
// twin-stick game: he aims one way and travels another most of the time, which no frame showed at all.
//
// TWO DIRECTIONS, ONE MAN. The helmet, trunk and gun face the aim. The legs, the lean and the cape belong to the travel:
//   travel within a quarter turn of the aim   the legs point along the travel, the body is twisted over them
//   travel behind him                         he backs away: the legs still point with the body and the stride runs backward
// The lean is always toward where he is going (away from it as he brakes), and the cloth always streams from where he was.
//
// THE DASH is XLR8's body language at this man's speed: he is leaning before he is moving, the legs blur under him, and he
// stops by throwing both heels out ahead, sitting back against his own weight, and folding down over his boots. His feet
// stay close together throughout: he crosses the floor as one block, not as a hurdler.
import { legsTo } from './m1HeroParts.js';

const Q = Math.SQRT1_2, r = Math.round;
/** Eighths of a turn on the screen, clockwise from the right (y is down). */
export const WAYS = [[1, 0], [Q, Q], [0, 1], [-Q, Q], [-1, 0], [-Q, -Q], [0, -1], [Q, -Q]];
const FACE = { side: 0, down: 1, front: 2, up: 7, back: 6 };
/** Is he backing away? Which way do his legs point? */
export function legWay(v, d) { const k = (d - FACE[v] + 8) % 8, back = k > 2 && k < 6; return { back, way: back ? (d + 4) % 8 : d }; }

const flat = (v) => v === 'front' || v === 'back';
// how far the hips ride above the deck through the stride, and the shoulders' counter-swing
const BOB = [-1, 0, -1, -2, -1, 0, -1, -2], SWING = [1, 1, 0, -1, -1, -1, 0, 1];
// THE GUN HAS WEIGHT. It hangs from his hands, so it does what the body does one frame later and further: he comes down on a
// foot and rises again while it is still sinking, then it is pulled up after him. The step on the gun's own side drops it
// deeper. Its muzzle, the far end, is last of all: it tips down after the gun has stopped and floats as it is lifted.
// In cells and, for the muzzle, in steps of the gun's own 64 pictures (down is +).
const RIDE_Y = [-1, -1, 0, -1, -2, -1, 1, 0], RIDE_X = [1, 0, -1, 0, 1, 1, -1, -1], TIP = [1, 0, -1, 1, 1, -1, -1, 1], YAW = [1, 1, 0, -1, -1, -1, 0, 1];
/** How far the gun (and the hands on it) rides off its line on frame `k` of the run, in the body's own frame. */
export function gunRide(v, k) { return flat(v) ? [YAW[k], RIDE_Y[k]] : [RIDE_X[k], RIDE_Y[k]]; }
/** What its muzzle does on that frame: seen from the side it tips, seen from the front or behind it swings with the shoulders. */
export function gunTip(v, k) { return flat(v) ? YAW[k] : TIP[k]; }
// where the hands are when he carries the gun, per view: [near, far]
const HANDS = { side: [[16, 15]], down: [[12, 17], [15, 16]], up: [[20, 12]], front: [], back: [] };

/** Frame `k` of the run, travelling along `d`. `gun`: the trunk is taking a shot's recoil, the legs do not care. */
export function RUN(v, d, k, gun) {
  const b = BOB[k], sw = SWING[k], f = (k / 4) % 1, [tx, ty] = WAYS[d], { back, way } = legWay(v, d), ahead = d === FACE[v];
  const L = gun ? 0 : ahead ? (flat(v) ? 0 : 2) : r(tx * 1.4), [h, fh] = HANDS[v], kick = gun ? 1 : 0;
  const o = { b, lean: L, head: gun ? r(tx) - 1 : L, sh: gun ? -1 : v === 'side' ? r(-sw * 0.6) : 0, legs: (g, c, y, slim) => legsTo(g, way, c, y, k, (k + 4) % 8, slim) };
  // the cloth hangs from the shoulders and is dragged back from the travel
  if (flat(v)) {
    const side = v === 'front' ? 1 : -1;
    Object.assign(o, { tx: 0, hx: r(tx), hy: gun ? (v === 'front' ? -1 : 1) : v === 'front' && ahead ? 1 : 0, wave: f, cape: r(-tx * 3), flare: back ? 1 : 0 });
    o.arms = v === 'front' ? { ly: gun ? -1 : 0, lhx: 8, lhy: 17 - kick, rhx: 14, rhy: 17 - kick } : { ly: sw * side > 0 ? -1 : 0, ry: sw * side > 0 ? 0 : -1, lhx: 4, lhy: 18 - sw, rhx: 18, rhy: 18 + sw };
  } else o.hang = { sweep: v === 'side' ? r(3 * tx) : r(3 * tx * (ty > 0.5 && v === 'up' ? 0.5 : 1)), f, rows: v === 'side' ? 9 : ty < -0.5 ? 11 : 10, w: 5 };
  // the hands stay on the gun wherever it rides
  const [gx, gy] = gunRide(v, k);
  if (h) o.hand = [h[0] - kick + gx, h[1] + gy];
  if (v === 'up' && o.hang) o.hang.w = 10;
  if (fh) o.fhand = [fh[0] - kick + gx, fh[1] + gy];
  if (o.arms) for (const q of ['l', 'r']) { o.arms[`${q}hx`] += v === 'front' ? gx : 0; o.arms[`${q}hy`] += gy; }
  return o;
}

/** Standing: 0 to 3 are one breath (helmet down, shoulders down, helmet up), 4 is a shot fired from the stance. */
export function REST(v, k) {
  const b = [0, 0, 1, 1, 0][k], headY = [0, 1, 0, -1, 0][k], gun = k === 4, [h, fh] = HANDS[v], kick = gun ? 1 : 0;
  const o = { b, lean: gun ? -1 : 0, head: gun ? -1 : 0, headY, hy: headY, sh: gun ? -1 : 0, hang: { sweep: 0, f: 0, rows: 10 - b, amp: 0 }, wave: null };
  if (flat(v)) { o.legs = (g, c, y) => legsTo(g, FACE[v], c, y, 'st', 'st'); if (v === 'front') o.arms = gun ? { ly: -1, lhx: 8, lhy: 16, rhx: 14, rhy: 16 } : { lhx: 8, lhy: 17, rhx: 14, rhy: 17 }; else if (gun) o.arms = { ry: -1, rhy: 17 }; }
  else o.stand = true;
  if (h) o.hand = [h[0] - kick, h[1] + b];
  if (fh) o.fhand = [fh[0] - kick, fh[1] + b];
  return o;
}

// [hips down, lean along the travel, near leg, far leg, the same two when he is backing away, cape length (+ streams, - swings past)]
const D = {
  go:   [2, 3, 'goN', 'goF', 'lead', 'under', 6],
  a:    [1, 4, 'under', 'tuck', 'tuck', 'under', 9],
  b:    [1, 4, 'trail', 'lead', 'lead', 'trail', 10],
  c:    [1, 4, 'tuck', 'under', 'under', 'tuck', 10],
  d:    [1, 4, 'lead', 'trail', 'trail', 'lead', 10],
  skid: [1, -3, 'digN', 'digF', 'under', 'trail', -6],
  hit:  [3, 0, 'sitN', 'sitF', 'sitN', 'sitF', -7],
  rise: [1, 0, null, null, null, null, 0],
};
export const BEATS = Object.keys(D);
/** Where that beat holds the gun, in cells off its true line: down with the crouch, out with the lean. */
export function gunShift(v, d, k) { const [b, L] = D[k], [tx, ty] = WAYS[d], go = L > 0; return [r(tx * (go ? 2 : L < 0 ? -1 : 0)), b + (go && ty > 0.9 ? 1 : 0)]; }
const WAVE = { go: 0, a: 0.15, b: 0.4, c: 0.65, d: 0.9, skid: 0.2, hit: 0.5, rise: 0 };

/** Beat `k` of a dash along `d` with the body facing `v`. */
export function DASH(v, d, k) {
  const [b, L, n, f, bn, bf, len] = D[k], [tx, ty] = WAYS[d], { back, way } = legWay(v, d), go = L > 0, ahead = d === FACE[v], lean = r(tx * L * (ahead || !go ? 1 : 0.8));
  const down = go ? (ty > 0.5 ? 1 : 0) : 0, o = { b: b + (go && ty > 0.9 ? 1 : 0), lean, head: lean + (go ? r(tx) : 0), headY: go ? (ty > 0.5 ? 1 : 0) : ty > 0.5 && L < 0 ? -1 : 0, wave: null };
  if (n) o.legs = (g, c, y, slim) => legsTo(g, way, c, y - (o.b - b), back ? bn : n, back ? bf : f, slim);
  else if (flat(v)) o.legs = (g, c, y) => legsTo(g, FACE[v], c, y, 'st', 'st');
  else o.stand = true;
  const cling = ahead ? false : back && (d - FACE[v] + 12) % 8 === 0, w = Math.abs(ty) > 0.9 ? 10 : Math.abs(ty) > 0.5 ? 8 : 7;
  if (len > 0 && !cling) o.blow = [-tx, -ty * 0.8 + (ty === 0 ? -0.06 : 0), { len: len - (Math.abs(ty) > 0.5 ? 2 : 0), w, f: WAVE[k] }];
  else if (len < 0) { o.hang = { sweep: -r(tx), f: WAVE[k], rows: 8 - Math.max(0, o.b - 1), amp: 0.5 }; if (!cling) o.wrap = [tx, ty * 0.8 + 0.25, { len: -len, w: 5, f: WAVE[k] }]; }
  else o.hang = { sweep: cling ? -2 : 0, f: WAVE[k], rows: 9 - (o.b > 1 ? 1 : 0), amp: 0.6 };
  if (v === 'up' && o.hang) o.hang.w = 10;
  if (flat(v)) {
    const front = v === 'front';
    Object.assign(o, { tx: r(lean * 0.4), hx: r(lean * 0.8) + (go ? r(tx * 0.6) : 0), hy: go ? (ty > 0.5 ? 2 : ty < -0.5 ? -1 : 1) : L < 0 ? r(-ty) : 0, cape: len < 0 ? r(tx * 2) : 0, flare: len < 0 ? 2 : cling ? 1 : 0 });
    o.arms = front ? { lhx: 8, lhy: 17, rhx: 14, rhy: 17 } : { lhx: 3, lhy: 17, rhx: 19, rhy: 17 };
    if (o.wrap && front) o.wrap = null;
    if (o.blow && front && ty > 0.5) Object.assign(o.blow[2], ty > 0.9 ? { len: len + 2, w: 15, taper: 0.25, amp: 1.4 } : { len: len + 1, w: 10 });      // coming at the camera it stands up behind his helmet
  }
  const [h, fh] = HANDS[v], [gx, gy] = gunShift(v, d, k);
  if (h) o.hand = [h[0] + gx, h[1] + gy];
  if (fh) o.fhand = [fh[0] + gx, fh[1] + gy];
  return o;
}
