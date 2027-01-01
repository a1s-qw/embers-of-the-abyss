import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const p=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[];
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
  p.setDefaultTimeout(7000);
  p.on('dialog',d=>d.accept());
  await p.route('https://**',r=>r.abort());
  await p.goto('http://127.0.0.1:8080/');
  const key='embers_of_the_abyss_save_v2';
  await p.waitForFunction(k=>!!localStorage.getItem(k),key);
  await p.evaluate(k=>{
    const a=JSON.parse(localStorage.getItem(k));a.characters[0].gold=3000;a.characters[0].level=2;
    localStorage.setItem(k,JSON.stringify(a));
  },key);
  await p.reload();
  await p.click('#btn-enter-abyss');
  await p.waitForSelector('.game-canvas');
  const click=name=>p.getByRole('button',{name,exact:true}).click();
  await p.keyboard.press('j');
  await p.locator('.ledger').waitFor();
  assert.equal(await p.locator('.ledger section:first-child article').count(),6);
  await click('神器工坊');
  await p.locator('.wares').waitFor();
  assert.equal(await p.locator('.wares article').count(),6);
  await p.keyboard.press('Escape');
  for(const name of ['无尽之塔','深渊撤离','遗迹探索','首领车轮战','水晶守卫','限时秘境','悬赏追猎','世界首领']){
    await p.keyboard.press('v');
    await p.locator('.exp-list button').filter({hasText:name}).click();
    await click('进入'+name);
    await p.locator('.exp-tracker').filter({hasText:name}).waitFor();
    await p.keyboard.down('w');await p.waitForTimeout(170);await p.keyboard.up('w');
    await p.mouse.click(700,368);
    await p.waitForTimeout(170);
    await click('回城');
    await p.locator('.expedition-link').waitFor();
  }
  assert.deepEqual(errors,[]);
  console.log('Eight expeditions passed');
}finally{await browser.close()}
