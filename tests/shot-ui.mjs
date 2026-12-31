// SHOT: every menu, card and HUD state as the player sees it, 720x1280 (dev server on :5173).
// usage: node tests/shot-ui.mjs <outdir> <a|b|c>   a: title, records, briefing, both result screens; b: HUD without
// flags, pause, controls, draft, dialogue, debug; c: HUD with the full look. The three arms may run at once.
// Looks only, no checks. The rig stands still, so the HUD shots show a hurt man; the wave is not seeded.
import { createRequire } from 'module';
import { mkdirSync } from 'fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [,,S='/tmp/crix-ui',arm='a']=process.argv; mkdirSync(S,{recursive:true}); const FULL='visualPilot=v2c&polish=p1&fxPilot=p2a3&motion=m1&world=w2&model=s1&shots=f1&zones=z1&carry=c1';
const b=await chromium.launch(), p=await b.newPage({viewport:{width:720,height:1280}}); p.on('pageerror',e=>console.log('ERR',e.message));
const shot=n=>p.screenshot({path:`${S}/${n}.png`}), w=ms=>p.waitForTimeout(ms), act=(s)=>p.waitForFunction(k=>window.game?.scene.isActive(k),s,{timeout:30000});
const go=async(q='')=>{await p.goto('http://localhost:5173/?'+q);await act('Title');await w(700)};
const menu=async(k,data,n,t=900)=>{await p.evaluate(([k,d])=>{const g=game.scene.getScene('Game');g.scene.launch(k,{...d,game:g});g.scene.pause();g.scene.pause('HUD')},[k,data||{}]);await w(t);await shot(n);await p.evaluate(k=>{game.scene.stop(k);game.scene.resume('Game');game.scene.resume('HUD')},k);await w(200)};
if(arm==='a'){
 await go(); await p.evaluate(()=>localStorage.setItem('crix.stats',JSON.stringify({runs:12,wins:2,bestKills:486,bestTime:742000,totalKills:3120,bestScore:96500,bestScoreEndless:283542,bestEndlessSector:9,bestMaxCombo:2}))); await go(); await shot('01-title');
 await p.mouse.click(360,1184); await w(700); await shot('02-records');
 await p.evaluate(()=>{game.scene.stop('Title');game.scene.start('Intro')}); await w(4000); await shot('03-intro');
 const st={clearTime:412000,stealthKills:4,kills:143,damageTaken:380,maxCombo:3.5,score:128400,sector:7};
 await p.evaluate(s=>{game.scene.stop('Intro');game.scene.start('GameOver',{win:false,mode:'endless',stats:s})},st); await w(5000); await shot('10-gameover-endless');
 await p.evaluate(s=>{game.scene.start('GameOver',{win:true,stats:s})},st); await w(5000); await shot('11-victory');
}else{
 await go('nodlg=1'+(arm==='c'?'&'+FULL:'')); await p.evaluate(()=>{game.scene.stop('Title');game.scene.start('Game',{mode:'endless'})}); await act('HUD'); await w(2600);await p.evaluate(()=>{const q=game.scene.getScene('Game').player;q.takeDamage=()=>{}});await w(2200); await shot(arm==='c'?'05-hud-full-look':'04-hud-default');
 if(arm==='b'){ await menu('Pause',null,'06-pause'); await menu('Controls',null,'07-controls'); await menu('Upgrade',null,'08-upgrade'); await menu('Dialogue',{name:'DARTH VADER',sub:'LORD OF THE SITH',color:'#ff2828',text:'You have come far, bounty hunter.',traits:[]},'09-dialogue',2500); await menu('Debug',null,'12-debug'); }
}
await b.close(); console.log(arm,'done');
