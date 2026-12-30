// The whole floor in one still, for staging: `node tools/cinema/scout.mjs --shot=map --take=floor --size=1600x1600 --stills=2`
export const takes = { floor: { ticks: 4, set: (c) => { c.hush(); c.bare(); c.put(60, 60); }, cam: (c) => c.cam.still(800, 720, 4) } };
