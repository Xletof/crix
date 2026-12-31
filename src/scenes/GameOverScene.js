import Phaser from 'phaser';
import { VIEW } from '../config.js';
import { SFX, stopMusic } from '../systems/FX.js';
import { loadStats, saveStats } from './TitleScene.js';
import { rankFor } from '../data/ranks.js';
import { seedToCode } from '../systems/rng.js';
import { ensure, words, number, Lid, comma, C } from '../ui/kit.js';
import { floor } from '../ui/floors.js';
import { leave } from '../ui/doors.js';
import { ledger, clock } from '../ui/parts.js';

// The count. Endless is measured in sectors, so the sector stands there in the size of a wall; a campaign is won or it is not. Under it
// the score, gold only when it is a record, and the mark it earned. AGAIN is where the thumb already is.

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create({ win, stats, mode }) {
    this._newScoreRecord = false;
    stopMusic();
    if (win) SFX.victory();
    else SFX.defeat();

    const globalStats = loadStats();
    globalStats.runs = (globalStats.runs || 0) + 1;
    if (win) globalStats.wins = (globalStats.wins || 0) + 1;

    // Compare and update records
    if (stats) {
      if (win) {
        if (!globalStats.bestTime || stats.clearTime < globalStats.bestTime) {
          globalStats.bestTime = stats.clearTime;
        }
      }
      globalStats.bestStealthKills = Math.max(globalStats.bestStealthKills || 0, stats.stealthKills);
      globalStats.bestMaxCombo = Math.max(globalStats.bestMaxCombo || 1.0, stats.maxCombo);
      globalStats.lastDamageTaken = stats.damageTaken;
      globalStats.bestKills  = Math.max(globalStats.bestKills || 0, stats.kills || 0);
      globalStats.totalKills = (globalStats.totalKills || 0) + (stats.kills || 0);
      // Score records are kept per MODE. Campaign and endless score on
      // completely different curves — endless keeps paying out for as long as
      // you survive — so one shared best would make the campaign record
      // permanently unbeatable and meaningless.
      const scoreKey = mode === 'endless' ? 'bestScoreEndless' : 'bestScore';
      const prevBest = globalStats[scoreKey] || 0;
      globalStats[scoreKey] = Math.max(prevBest, stats.score || 0);
      this._newScoreRecord = (stats.score || 0) > prevBest && (stats.score || 0) > 0;
      globalStats.totalScore = (globalStats.totalScore || 0) + (stats.score || 0);
      if (mode === 'endless') {
        globalStats.bestEndlessSector = Math.max(globalStats.bestEndlessSector || 0, stats.sector || 0);
      }
    }
    saveStats(globalStats);

    ensure(this); this.cameras.main.setBackgroundColor(C.ink);
    const cx = VIEW.width / 2, endless = mode === 'endless', s = stats || {}, score = s.score || 0, best = (endless ? globalStats.bestScoreEndless : globalStats.bestScore) || 0, rank = rankFor(score, endless ? 'endless' : 'campaign'), D = { depth: 3 };
    floor(this, 'end');

    // ── What happened ───
    let y;
    if (endless) {
      words(this, cx, 106, 'YOU WENT DOWN IN SECTOR', { cell: 3, ...D });
      this.big = number(this, cx, 348, s.sector || 1, 10, D); y = 612;
    } else {
      words(this, cx, 214, win ? 'VADER\nIS DOWN.' : 'YOU WENT\nDOWN.', { cell: 10, lead: 0, ...D });
      words(this, cx, 380, win ? 'THEY ARE FREE. YOU BROUGHT THEM OUT.' : 'THE DOOR IS STILL SHUT.', { cell: 2, ...D }); y = 500;
    }
    // ── What it was worth ───
    this.score = words(this, cx, y, comma(score), { cell: 8, color: this._newScoreRecord ? C.gold : C.pale, ...D });
    words(this, cx, y + 66, this._newScoreRecord ? 'THAT IS A RECORD.' : `YOUR BEST IS ${comma(best)}.`, { cell: 3, color: this._newScoreRecord ? C.gold : C.steel, ...D });
    // Endless runs care about depth reached more than elapsed time.
    const { next } = rank, rows = [
      [next ? `RANK. ${next.id} AT ${comma(next.at)}.` : 'RANK. THE TOP ONE.', rank.name, C.gold],
      endless ? ['DEEPEST SECTOR', comma(globalStats.bestEndlessSector)] : ['TIME', clock(s.clearTime)],
      ['DOWN', comma(s.kills)], ['HIGHEST CHARGE', `×${(s.maxCombo || 1).toFixed(1)}`], ['HP LOST', comma(s.damageTaken)],
    ];
    const l = ledger(this, y + 126, rows, { ...D, step: 52 });

    // ── And now ───
    const at = 1022;
    this.again = new Lid(this, { x: cx, y: at + 30, w: 480, h: 112, tone: 'pale', label: 'AGAIN', cell: 6, stay: true, onPress: () => leave(this, 'Game', { mode: endless ? 'endless' : 'campaign' }, endless ? 1 : null) });
    this.home = new Lid(this, { x: cx, y: at + 156, w: 236, h: 72, label: 'TITLE', stay: true, onPress: () => leave(this, 'Title') });
    // The run's seed, as the short code the player can read back to us.
    if (s.seed != null) words(this, cx, VIEW.height - 24, `SEED ${seedToCode(s.seed)}`, { cell: 2, color: C.dim, ...D });
  }
}
