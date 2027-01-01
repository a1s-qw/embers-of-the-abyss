// Exercise the desktop UI contract in an isolated browser. The native host is
// tested separately on Windows. This fixture never opens the user's game.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const page=await browser.newPage();
  const errors=[],display=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('dialog',d=>d.accept());
  page.setDefaultTimeout(12000);
  let entries=[];
  await page.exposeFunction('host',async(cmd,data)=>{
    if(cmd==='read_games')return {path:'isolated',entries};
    if(cmd==='write_game'){
      if(!data.snapshot)entries=entries.filter(e=>!e.current);
      entries.unshift({time:Date.now(),current:!data.snapshot,raw:data.raw});
    }else if(cmd==='display')display.push(data);
    else throw Error(cmd);
  });
  await page.addInitScript(()=>{window.__TAURI__={core:{invoke:(...args)=>window.host(...args)}}});
  await page.goto('http://127.0.0.1:8080/');
  await page.locator('#btn-enter-abyss').waitFor();
  const games=()=>page.evaluate(()=>window.__TAURI__.core.invoke('read_games'));
  for(let i=0;i<120&&!entries.some(e=>e.current);i++)await wait(50);
  assert.ok(entries.some(e=>e.current),'First save did not finish');
  const current=(await games()).entries.find(e=>e.current);
  const parsed=JSON.parse(current.raw),name='远征者42';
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
  assert.deepEqual(display,[{full:true,width:0},{full:false,width:0},{full:false,width:960}]);
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('#btn-enter-abyss')?.textContent.includes('远征者42'));
  await page.locator('.archives summary').click();
  await page.locator('.archives details button').filter({hasText:'亚瑟'}).first().click();
  await page.waitForFunction(()=>document.querySelector('#btn-enter-abyss')?.textContent.includes('亚瑟'));
  assert.deepEqual(errors,[]);
  console.log('Desktop UI contract, import, display, reload and restore passed');
}finally{await browser.close()}
