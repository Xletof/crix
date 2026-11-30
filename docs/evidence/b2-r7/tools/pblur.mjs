// matrix row 17 extended: a touch hold cancelled by window blur (focus loss), then the finger lifted
import fs from 'fs';
import { launch, boot, LINK } from './pboot.mjs';
const LIBSRC = fs.readFileSync(new URL('./pmatrix.mjs', import.meta.url), 'utf8');
const LIB = eval('(' + LIBSRC.slice(LIBSRC.indexOf('const LIB = () => {') + 'const LIB = '.length, LIBSRC.indexOf('\n};\n', LIBSRC.indexOf('const LIB = () => {')) + 2) + ')');
const browser = await launch();
const page = await boot(browser, `${LINK}&b2pd=1`);
await page.evaluate(LIB);
const r = await page.evaluate(() => {
  const gs = window.__gs; window.__stage(800, 900); const a = window.__lane(600, 20); const q = window.__at(a, 250); window.__dummy('grunt', q.x, q.y);
  window.__charge(); window.__touchDown(); window.__adv(14);
  window.dispatchEvent(new Event('blur')); window.__adv(3);
  const afterBlur = { cancels: { ...gs._b2.superInput.stats.cancels }, phase: gs._b2.superInput.state.phase, btnHeld: window.game.scene.getScene('HUD').superButton.pointerId != null };
  window.__touchUp(); window.__adv(40);
  return { afterBlur, casts: window.__pd().casts.length, superCharge: gs.player.superCharge, taps: gs._b2.superInput.stats.taps };
});
console.log(JSON.stringify(r));
await browser.close();
