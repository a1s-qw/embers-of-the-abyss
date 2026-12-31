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
  await page.goto('http://127.0.0.1:8080/');
  await page.click('#btn-enter-abyss');
  await page.waitForSelector('.game-canvas');
  await page.waitForTimeout(800);
  for (const [width,height] of [[1280,712],[1024,600],[1440,900]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(400);
    assert.equal(await page.locator('.game-canvas').evaluate(c=>c.width),width*2);
    await page.keyboard.press('t');
    const inspector = page.locator('.tree-inspector');
    await inspector.waitFor();
    const info=await inspector.evaluate(el=>{
      el.scrollTop=el.scrollHeight;
      const last=el.querySelector('button:last-of-type');
      const b=Array.from(el.querySelectorAll('button')).at(-1).getBoundingClientRect();
      return [el.scrollHeight,el.clientHeight,b.bottom,el.getBoundingClientRect().bottom];
    });
    console.log('Star chart',width,height, info);
    assert.ok(info[2] <= info[3]+1 && info[3] <= height);
    await page.keyboard.press('k');
    await page.getByText(/技能形态改造符文/).first().waitFor();
    await page.keyboard.press('Escape');
    await page.keyboard.press('i');
    await page.locator('.inv-layout').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.modal-backdrop').waitFor({state:'hidden'});
  }
  await page.mouse.click(720,550);
  await page.keyboard.press('m');
  await page.locator('.modal-backdrop').waitFor();
  await page.keyboard.press('Escape');
  const bad = await page.evaluate(async()=>{
    const urls=performance.getEntriesByType('resource').filter(r=>r.name.includes('/assets/') && r.initiatorType==='img');
    const broken=[];
    await Promise.all(urls.map(async ({name})=>{const img=new Image(); img.src=name;try{await img.decode()}catch{broken.push(name)}}));
    return {count:urls.length,broken};
  });
  console.log('Asset check',bad.count,bad.broken.slice(0,15));
  assert.ok(bad.count>200 && !bad.broken.length);
  assert.deepEqual(errors,[]);
} finally { console.log('Browser errors',errors.slice(0,15));await browser.close(); }
