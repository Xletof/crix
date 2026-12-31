import Phaser from 'phaser';
import { rankFor } from '../data/ranks.js';
import { VIEW } from '../config.js';
import { getDuelRequest } from '../systems/debug.js';
import { addTitleLogo } from '../title/logo.js';
import { ensure, words, Lid, number, box, comma, C, CELL } from '../ui/kit.js';
import { floor, prepare } from '../ui/floors.js';
import { DAIS, TOP } from '../ui/deck.js';
import { leave, installDoors } from '../ui/doors.js';
import { ledger, settings, clock } from '../ui/parts.js';

// THE TITLE IS THE LAST PICTURE OF THE FILMS: the name over the deck, and him under it, standing in the light. Below him, what there is
// to do. ENDLESS first: it is short, it can be repeated, and it has a score to beat, which stands right above it.
const CX = VIEW.width / 2, HERO = { x: CX, y: (DAIS.y + TOP) * CELL - 34 };

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    document.getElementById('moment')?.remove();   // index.html's own line, up until there is something to see
    // `?duel=` skips the title entirely. The point of that flag is to remove
    // every step between opening a link and looking at the fight, and a menu
    // you have to tap through is one of the steps.
    if (getDuelRequest()) {
      this.scene.start('Game', { mode: 'endless' });
      return;
    }
    ensure(this); installDoors(this); this.page = null;
    this.cameras.main.setBackgroundColor(C.ink).setRoundPixels(true);
    floor(this, 'title', () => prepare('end', 'log'));
    addTitleLogo(this, CX, 292, 428);
    this._hero();

    const st = loadStats(), best = st.bestScoreEndless || 0, mid = { depth: 3 };
    if (best > 0) {
      const rank = rankFor(best, 'endless');
      words(this, CX, 880, `BEST ${comma(best)}`, { cell: 4, color: C.gold, ...mid });
      words(this, CX, 918, `RANK ${rank.name}. SECTOR ${st.bestEndlessSector || 0}. ${rank.next ? `${rank.next.id} AT ${comma(rank.next.at)}.` : 'TOP RANK.'}`, { cell: 2, color: C.pale, ...mid });
    } else {
      // No record yet: say what to do instead of showing a zero.
      words(this, CX, 896, 'NO SCORE YET. SET ONE.', { cell: 3, ...mid });
    }

    this.endless = new Lid(this, { x: CX, y: 1002, w: 480, h: 108, tone: 'pale', label: 'ENDLESS', cell: 5, ly: -12, stay: true, onPress: () => leave(this, 'Game', { mode: 'endless' }, 1) });
    this.endless.on(words(this, CX, 1034, 'SECTORS UNTIL YOU DROP.', { cell: 2, font: 'flat', color: '#39445a' }));
    this.campaign = new Lid(this, { x: CX - 122, y: 1130, w: 236, h: 80, label: 'CAMPAIGN', fit: 212, stay: true, onPress: () => leave(this, 'Intro') });
    this.records = new Lid(this, { x: CX + 122, y: 1130, w: 236, h: 80, label: 'RECORDS', fit: 212, onPress: () => this._open('records') });
    this.options = new Lid(this, { x: VIEW.width - 52, y: 52, w: 64, h: 64, deep: 3, tone: 'dark', icon: 'i-gear', ix: VIEW.width - 52, seed: 3, onPress: () => this._open('settings') });
    words(this, CX, 1212, st.runs ? '' : 'LEFT THUMB WALKS. RIGHT THUMB SHOOTS.', { cell: 2, color: C.steel, ...mid });

    // The build stamp: the only answer to "is this the new build" on a phone.
    words(this, VIEW.width - 14, VIEW.height - 20, typeof __BUILD_ID__ !== 'undefined' ? __BUILD_ID__ : 'DEV', { cell: 2, color: C.dim, ox: 1, ...mid });
  }

  // He stands at the size he is played at: a small man on a big deck. The polished floor shows him twice.
  _hero() {
    const him = this.add.sprite(HERO.x, HERO.y, 'player', 0).setDepth(2), feet = HERO.y + him.displayHeight * 0.42;
    him.play('mando-idle-front');
    const twin = this.add.sprite(HERO.x, 2 * feet - HERO.y, 'player', 0).setFlipY(true).setAlpha(0.2).setDepth(1), shade = this.add.graphics().setDepth(1.5);
    shade.fillStyle(0x05060c, 0.55).fillRect(HERO.x - 28, feet - 4, 56, 4).fillRect(HERO.x - 36, feet, 76, 8).fillRect(HERO.x - 24, feet + 8, 56, 4);
    him.on('animationupdate', () => twin.setFrame(him.frame.name)); this.hero = him;
  }

  // A page is laid over the title and taken off again: a cut, like the films'.
  _open(page) {
    if (this.page) return;
    this.page = page; const D = 100, objs = [], keep = (o) => { objs.push(o); return o; }, back = new Lid(this, { x: CX, y: 1172, w: 300, h: 84, tone: 'pale', label: 'BACK', depth: D + 4, onPress: () => this._shut() });
    keep(box(this, 0, 0, VIEW.width, VIEW.height, C.ink, 1, D)).setInteractive();
    floor(this, 'log', (im) => { if (this.page === page) keep(im.setDepth(D + 1)); else im.destroy(); });
    this.pageObjs = objs; objs.push(...back.objs);
    if (page === 'records') this._records(D + 3, objs); else { keep(words(this, CX, 250, 'SETTINGS', { cell: 8, depth: D + 3 })); objs.push(...settings(this, 420, { depth: D + 3 }).objs); keep(words(this, CX, 830, 'STICKS IN THE WRONG PLACE?\nPAUSE A RUN, MOVE THE CONTROLS.', { cell: 2, color: C.steel, depth: D + 3 })); }
    this.input.keyboard?.once('keydown-ESC', () => this._shut());
  }
  _shut() { if (!this.page) return; this.page = null; for (const o of this.pageObjs) o.destroy(); this.pageObjs = null; }

  _records(depth, objs) {
    const s = loadStats(), deep = s.bestEndlessSector || 0, grade = (v, mode) => (v ? `${comma(v)} ${rankFor(v, mode).name}` : '-');
    objs.push(number(this, CX, 330, deep, 11, { depth }), words(this, CX, 586, deep === 1 ? 'SECTOR DEEP' : 'SECTORS DEEP', { cell: 4, depth }));
    const l = ledger(this, 668, [
      ['BEST SCORE, ENDLESS', grade(s.bestScoreEndless, 'endless'), C.gold], ['BEST SCORE, CAMPAIGN', grade(s.bestScore, 'campaign'), C.gold],
      ['FASTEST CAMPAIGN', clock(s.bestTime)], ['MOST DOWN IN ONE RUN', comma(s.bestKills)], ['DOWN SO FAR', comma(s.totalKills)], ['RUNS', comma(s.runs)], ['CAMPAIGNS WON', comma(s.wins)],
    ], { depth, step: 54 });
    objs.push(...l.objs, words(this, CX, l.end + 22, s.totalKills ? 'THEY KEEP COMING.' : 'NOTHING YET. THEY ARE WAITING.', { cell: 2, color: C.steel, depth }));
  }
}

export function loadStats() {
  try {
    return JSON.parse(localStorage.getItem('crix.stats') || '{}');
  } catch (_) {
    return {};
  }
}

export function saveStats(s) {
  try {
    localStorage.setItem('crix.stats', JSON.stringify(s));
  } catch (_) { /* noop */ }
}
