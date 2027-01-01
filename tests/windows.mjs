import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
let browser;
try{
  for(let attempt=0;attempt<60&&!browser;attempt++){
    try{browser=await chromium.connectOverCDP('http://127.0.0.1:9364',{timeout:2000})}catch(error){if(attempt===12)console.log(error.message);await wait(500)}
  }
  assert.ok(browser,'WebView2 did not start');
  const context=browser.contexts()[0];
  const page=context.pages()[0]||await context.waitForEvent('page',{timeout:10000});
  page.on('pageerror',err=>console.log(err.message));
  page.on('dialog',d=>d.accept());
  page.setDefaultTimeout(12500);
  console.log('Native',page.url());
  await page.waitForFunction(()=>!!window.__TAURI__?.core);
  await page.locator('#btn-enter-abyss').waitFor();
  const games=()=>page.evaluate(()=>window.__TAURI__.core.invoke('read_games'));
  await page.waitForFunction(async()=> (await window.__TAURI__.core.invoke('read_games')).entries.some(e=>e.current));
  const current=(await games()).entries.find(e=>e.current);
  const parsed=JSON.parse(current.raw);
  const name='远征者42';
  if(process.argv.includes('--reload')){
    assert.equal(parsed.characters[0].name,name);
    await page.locator('summary').click();
    await page.locator('.archives details button').filter({hasText:'亚瑟'}).first().click();
    await page.waitForFunction(()=>document.querySelector('#btn-enter-abyss')?.textContent.includes('亚瑟'));
    console.log('Reload and restore passed');
  }else{
    parsed.characters[0].name=name;
    await page.locator('.archives input').setInputFiles({name:'old.abyss',mimeType:'text/plain',buffer:Buffer.from('ABYSS2:'+Buffer.from(JSON.stringify(parsed)).toString('base64'))});
    await page.waitForFunction(()=>document.querySelector('#btn-enter-abyss')?.textContent.includes('远征者42'));
    await page.locator('#btn-enter-abyss').click();
    await page.keyboard.press('o');
    await page.getByRole('button',{name:'进入全屏'}).click();
    await page.getByRole('button',{name:'退出全屏'}).click();
    await page.getByLabel('窗口尺寸').selectOption('960');
    await page.keyboard.press('Escape');
    await page.keyboard.press('F3');
    await page.locator('.perf-readout').waitFor();
    await wait(1200);
    assert.equal(JSON.parse((await games()).entries.find(e=>e.current).raw).characters[0].name,name);
    console.log('Windows native bridge, import and display passed');
  }
}finally{if(browser)await browser.close()}
