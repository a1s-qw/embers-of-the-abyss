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
    // Observe the actual player shadow in world and screen coordinates.
    const original = CanvasRenderingContext2D.prototype.ellipse;
    CanvasRenderingContext2D.prototype.ellipse = function (x,y,rx,ry,...rest) {
      if (rx===14 && ry===7 && this.canvas.classList.contains('game-canvas')) {
        const pt = this.getTransform().transformPoint({x,y:y-12});
        window.hero = {x,y:y-12,sx:pt.x/2,sy:pt.y/2,frame:(window.hero?.frame??0)+1};
      }
      return original.call(this,x,y,rx,ry,...rest);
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
  const start = await position('start');
  await page.evaluate(()=>{
    for (const type of ['keydown','keyup']) document.activeElement.dispatchEvent(
      new KeyboardEvent(type,{bubbles:true,cancelable:true,key:'d',code:'KeyD'}));
  });
  await frames(4);
  const tap = await position('quick D');
  for (const key of ['a','d','w','s']) {
    const before = await position('before '+key);
    await page.keyboard.down(key);
    await page.waitForTimeout(380);
    await frames(2);
    await position('holding '+key);
    await page.keyboard.up(key);
    await page.waitForTimeout(520);
    const after = await position('released '+key);
  }
  assert.deepEqual(errors,[]);
} finally { console.log('Browser errors',errors.slice(0,15));await browser.close(); }
