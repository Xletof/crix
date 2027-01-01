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
// How much of a pull past the lead the centre takes. The HUMAN chose f1 and asked for a ring that follows "a little little less fast … 15% less"
// (2027-01-01): it takes 85% of it, and the leash lets out the rest until it is 80 px long. Without that end a long push would leave the thumb ever
// further out, and turning back would take ever longer. f2 is as the HUMAN played it.
export const FOLLOW = { f1: [0.85, 80 / 68], f2: [1, 1] };

export class Stick {
  constructor(lead = LEADS.f1, o = STICK, share = 1, far = 1) { this.o = o; this.lead = lead; this.share = share; this.far = far; this.reset(); }
  reset() { this.held = this.run = false; this.bx = this.by = this.x = this.y = this.ux = this.uy = this.d = 0; this.out = this.lead; return this; }
  down(x, y) { this.reset(); this.held = true; this.bx = this.x = x; this.by = this.y = y; }
  move(x, y) {
    if (!this.held) return;
    const dx = x - this.bx, dy = y - this.by, d = Math.hypot(dx, dy); this.x = x; this.y = y; this.d = Math.min(d, this.lead);
    // the leash: at rest as long as the lead; a pull beyond it moves the centre by `share` of the pull and lets the leash out by the rest, up to `far`
    if (d <= this.lead) this.out = this.lead;
    else if (d > this.out) { this.out = Math.max(this.out, Math.min(this.lead * this.far, d - (d - this.out) * this.share)); this.bx = x - dx / d * this.out; this.by = y - dy / d * this.out; }
    this.run = d >= (this.run ? this.o.stop : this.o.go); if (this.run) { this.ux = dx / d; this.uy = dy / d; }
  }
  get meant() { return this.run && this.d >= this.o.mean; }
}
