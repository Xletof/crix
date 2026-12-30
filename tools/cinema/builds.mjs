// Flag sets by name. The links in HANDOVER.md §0 are the source.
const FLAG = 'visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1';
const LIVING = `${FLAG}&motion=m1&world=w1&model=s1&shots=f1&zones=z1&carry=c1`;
const M1 = `${FLAG}&motion=m1`;
/** default: what everyone gets. flagship: the approved opt-in look. w1 / w2: the newest look with every candidate on. The others add one
 *  candidate at a time, so a matched pair differs by exactly one thing. */
export const LOOK = {
  default: '', legacy: 'baseline=legacy', flagship: FLAG, m1: M1, w1: LIVING, w2: LIVING.replace('world=w1', 'world=w2'),
  'w1-art': `${M1}&world=w1`, 'w2-art': `${M1}&world=w2`, 'w1-model': `${M1}&world=w1&model=s1`, 'w1-fire': `${M1}&world=w1&model=s1&shots=f1`, 'w1-zones': `${M1}&world=w1&model=s1&shots=f1&zones=z1`,
};
