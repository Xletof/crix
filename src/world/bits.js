// SMALL MOVING THINGS, drawn by hand on the texel grid. '.' is nothing; every other letter is a colour of `K`.
const K = { k: [14, 16, 22], d: [38, 42, 52], g: [74, 80, 94], l: [128, 136, 152], w: [206, 214, 226], r: [30, 26, 28], a: [255, 178, 70], b: [120, 200, 255], n: [22, 22, 26], o: [196, 128, 48], h: [60, 48, 40], e: [96, 100, 110] };
export function art(rows, map = K) { const w = Math.max(...rows.map((r) => r.length)), h = rows.length, px = new Uint8ClampedArray(w * h * 4); rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = map[r[x]] || K[r[x]]; if (!c || r[x] === '.') continue; const i = (y * w + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = c[3] ?? 255; } }); return { w, h, px }; }
const flip = (r) => r.map((s) => [...s].reverse().join(''));

// the little box on wheels that runs errands on every Imperial deck: side on, two frames of wheels
const DROID_R = ['..kkkkkkk..', '.kgllllllk.', '.kgggggglk.', 'kkddddddbkk', 'kddddddddak', '.kknkknkkk.', '..kk..kk...'];
const DROID_R2 = [...DROID_R.slice(0, 5), '.knkknkknk.', '...kk..kk..'];
const DROID_D = ['.kkkkk.', 'kglllgk', 'kgggggk', 'kdddddk', 'kdbdadk', 'kknnnkk', '.k...k.'], DROID_U = ['.kkkkk.', 'kglllgk', 'kgggggk', 'kdddddk', 'kdkdkdk', 'kknnnkk', '.k...k.'];
export const droid = () => ({ R: [art(DROID_R), art(DROID_R2)], L: [art(flip(DROID_R)), art(flip(DROID_R2))], D: [art(DROID_D)], U: [art(DROID_U)] });

// a figure behind glass: cap, tunic, two steps
const OFF1 = ['.nn.', 'nnnn', '.hh.', 'nnnn', 'nnnn', 'nnnn', '.nn.', '.nn.', 'n..n'], OFF2 = ['.nn.', 'nnnn', '.hh.', 'nnnn', 'nnnn', 'nnnn', '.nn.', '.nn.', '.nn.'];
export const officer = () => [art(OFF1), art(OFF2)];

// a TIE far out over the bay: head on, and banking
export const tie = () => [art(['l.......l', 'd..gwg..d', 'ddglkwgdd', 'd..ggg..d', 'g.......g']), art(['.l......l', '.d..gwg.d', 'dddglkwgd', 'd..ggg.d.', 'g......g.'])];
// its shadow going over the deck
export function tieShadow(k = 7) { const w = 9 * k, h = 9 * k, px = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = Math.abs(x - w / 2) / k, b = Math.abs(y - h / 2) / k; const wing = a > 3.3 && a < 4.2 && b < 4.2 - Math.max(0, a - 3.6), ball = a * a + b * b < 2.4, strut = b < 0.5 && a < 3.6; if (wing || ball || strut) { const i = (y * w + x) * 4; px[i] = 4; px[i + 1] = 6; px[i + 2] = 12; px[i + 3] = 130; } } return { w, h, px }; }

// steam: five frames of a puff opening and thinning out, in steps
export const steam = () => Array.from({ length: 6 }, (_, f) => { const w = 18, h = 22, px = new Uint8ClampedArray(w * h * 4), t = f / 5; for (const [dx, dy, r] of [[0, 0, 3], [-3, 3, 2.6], [3, 2, 2.6], [1, -4, 2.4], [-2, -3, 2]]) { const R = r * (0.7 + t * 1.1), X = w / 2 + dx * (0.6 + t), Y = h - 5 - t * 11 + dy * (0.6 + t * 0.6); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x - X, y - Y) / R; if (d > 1 || (t > 0.45 && (x + y) % 2 && d > 1.1 - t)) continue; const i = (y * w + x) * 4, a = (d < 0.5 ? 150 : 96) * (1 - t * 0.72); if (a > px[i + 3]) { px[i] = 190; px[i + 1] = 204; px[i + 2] = 222; px[i + 3] = a; } } } return { w, h, px }; });
// a soft round light and a runway lamp, stepped
export function blob(r, c, steps = 5) { const w = r * 2 + 1, px = new Uint8ClampedArray(w * w * 4); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const q = Math.max(0, 1 - Math.hypot(x - r, y - r) / (r + 0.5)), k = Math.round(q * q * steps) / steps, i = (y * w + x) * 4; px[i] = c[0] * k; px[i + 1] = c[1] * k; px[i + 2] = c[2] * k; px[i + 3] = 255; } return { w, h: w, px }; }

// what the fight leaves on the floor: the dark under a pair of boots, and the light of a shot or a blast
export function footShadow(w = 17, h = 7) { const px = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = ((x - (w - 1) / 2) / (w / 2)) ** 2 + ((y - (h - 1) / 2) / (h / 2)) ** 2; if (q > 1 || (q > 0.62 && (x + y) % 2)) continue; const i = (y * w + x) * 4; px[i] = 4; px[i + 1] = 5; px[i + 2] = 10; px[i + 3] = q < 0.4 ? 128 : 92; } return { w, h, px }; }
