// THE MOVE STICK'S RULE, as plain arithmetic (no Phaser: node runs it too). Where the thumb pushes says WHERE he runs; how far it pushes
// says nothing: past a small start he runs at his own full speed. The centre is on a short lead: push past it and it comes along behind
// the thumb, so turning back is always one short stroke away. Lengths are picture px; 10 to 11 of them are a millimetre on a phone.
// The audit, the numbers and what was tried and dropped: docs/engineering/feel.md
export const STICK = {
  go: 12,        // this far from the centre and he runs
  stop: 7,       // back inside this and he stands; between the two he keeps doing what he did, so nothing flickers
  mean: 36,      // a push this long is meant: the Super's heading may follow it (B2-R9 asks for a deliberate push, not a drift)
};
// The two feels the HUMAN compares: how far the centre lets the thumb go before it follows.
export const LEADS = { f1: 68, f2: 44 };

export class Stick {
  constructor(lead = LEADS.f1, o = STICK) { this.o = o; this.lead = lead; this.reset(); }
  reset() { this.held = this.run = false; this.bx = this.by = this.x = this.y = this.ux = this.uy = this.d = 0; return this; }
  down(x, y) { this.reset(); this.held = true; this.bx = this.x = x; this.by = this.y = y; }
  move(x, y) {
    if (!this.held) return;
    const dx = x - this.bx, dy = y - this.by, d = Math.hypot(dx, dy); this.x = x; this.y = y; this.d = Math.min(d, this.lead);
    if (d > this.lead) { this.bx = x - dx / d * this.lead; this.by = y - dy / d * this.lead; }
    this.run = d >= (this.run ? this.o.stop : this.o.go); if (this.run) { this.ux = dx / d; this.uy = dy / d; }
  }
  get meant() { return this.run && this.d >= this.o.mean; }
}
