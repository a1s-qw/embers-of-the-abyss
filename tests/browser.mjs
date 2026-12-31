import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({viewport:{width:1280,height:712},deviceScaleFactor:2});
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('response', r => { if (r.url().includes('/assets/') && !r.ok()) errors.push(r.url()); });
page.setDefaultTimeout(8500);
await page.route('https://**', route => route.abort());
try {
  await page.addInitScript(() => {
    // Read the real hero sprite's position after Canvas transforms, including DPR.
    const original = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      if (args.length===9 && args[0].src?.includes('/assets/heroes/') && this.canvas.classList.contains('game-canvas')) {
        const x=args[5]+args[7]/2, y=args[6]+args[8]-14;
        const pt = this.getTransform().transformPoint({x,y});
        window.hero = {x,y,sx:pt.x/2,sy:pt.y/2,frame:(window.hero?.frame??0)+1};
      }
      return original.apply(this,args);
    };
  });
  await page.goto('http://127.0.0.1:8080/');
  await page.click('#btn-enter-abyss');
  await page.waitForSelector('.game-canvas');
  await page.waitForFunction(()=>window.hero?.frame>4);
  async function position(label) {
    const hero = await page.evaluate(()=>window.hero);
    console.log(label,JSON.stringify(hero),await page.locator('.hud-top-left').innerText());
    return hero;
  }
  async function frames(n) {
    const f = await page.evaluate(()=>window.hero.frame);
    await page.waitForFunction(end=>window.hero.frame>=end,f+n);
  }
  const hud = await page.locator('.hud-top-left').innerText();
  const start = await position('start');
  await page.evaluate(()=>{
    for (const type of ['keydown','keyup']) document.activeElement.dispatchEvent(
      new KeyboardEvent(type,{bubbles:true,cancelable:true,key:'d',code:'KeyD'}));
  });
  await frames(4);
  const tap = await position('quick D');
  assert.ok(tap.x > start.x && tap.sx > start.sx);
  for (const [key,axis,sign] of [['a','x',-1],['d','x',1],['w','y',-1],['s','y',1]]) {
    const before = await position('before '+key);
    await page.keyboard.down(key);
    await page.waitForTimeout(380);
    await frames(2);
    await position('holding '+key);
    await page.keyboard.up(key);
    await page.waitForTimeout(520);
    const after = await position('released '+key);
    assert.ok((after[axis]-before[axis])*sign > 20, key+' world movement');
    assert.ok((after['s'+axis]-before['s'+axis])*sign > 20, key+' screen movement');
    assert.equal(await page.locator('.hud-top-left').innerText(),hud);
    await frames(6);
    const stopped = await page.evaluate(()=>window.hero);
    assert.equal(stopped[axis],after[axis]);
    assert.equal(stopped['s'+axis],after['s'+axis]);
  }
  const preIMe = await position('before IME');
  await page.evaluate(()=>{
    for(const type of ['keydown','keyup']) document.activeElement.dispatchEvent(
      new KeyboardEvent(type,{bubbles:true,cancelable:true,key:'Process',code:'KeyA',keyCode:229,isComposing:true}));
  });
  await frames(4);
  const ime = await position('IME A');
  assert.ok(ime.x<preIMe.x && ime.sx<preIMe.sx);
  await page.keyboard.down('d');
  await frames(4);
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  const blur = await position('blur');
  await frames(6);
  assert.equal((await position('after blur')).x,blur.x);
  await page.keyboard.up('d');
  await page.keyboard.down('w');
  await frames(4);
  await page.keyboard.press('i');
  await page.waitForSelector('.modal-backdrop');
  await page.keyboard.up('w');
  await page.keyboard.press('d');
  const modal = await position('modal');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.modal-backdrop',{state:'detached'});
  await frames(8);
  const closed = await position('closed');
  assert.deepEqual([closed.x,closed.y],[modal.x,modal.y]);
  await page.keyboard.down('a');
  await page.keyboard.down('w');
  await frames(8);
  await page.keyboard.up('w');
  await page.keyboard.up('a');
  const diagonal = await position('diagonal');
  assert.ok(diagonal.x<closed.x && diagonal.y<closed.y);
  assert.deepEqual(errors,[]);
} finally { console.log('Browser errors',errors.slice(0,15));await browser.close(); }
