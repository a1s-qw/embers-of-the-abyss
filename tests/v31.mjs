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
    const play = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      if(this.buffer?.duration>10) window.samples=(window.samples||0)+1;
      return play.apply(this,args);
    };
    const original = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      if(args[0].src?.includes('/assets/embers/effects.png')) window.fxFrames=(window.fxFrames||0)+1;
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
    console.log(label,JSON.stringify(hero),await page.locator('.hero-badge').innerText());
    return hero;
  }
  async function frames(n) {
    const f = await page.evaluate(()=>window.hero.frame);
    await page.waitForFunction(end=>window.hero.frame>=end,f+n);
  }
  const hud = await page.locator('.hero-badge').innerText();
  const snap = async name => {
    const img = (await page.screenshot({type:'jpeg',quality:60,scale:'css'})).toString('base64');
    for(let i=0;i<img.length;i+=4000) console.log('IMG_'+name+' '+img.slice(i,i+4000));
  };
  const step = n => page.locator('.mentor[data-step="'+n+'"]').waitFor();
  await step(0);
  await snap('camp');
  await page.keyboard.press('o');
  await page.locator('.options-panel').waitFor();
  await page.locator('.loot-rule select').selectOption('2');
  await snap('options');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Tab');
  await page.locator('.survey').waitFor();
  await snap('map');
  await page.locator('.destinations button').first().click();
  await page.locator('.objective').waitFor();
  await page.keyboard.press('Tab');
  await page.getByText('清除导航').click();
  await page.keyboard.down('s');
  await page.waitForFunction(()=>window.hero.y>567);
  await page.keyboard.up('s');
  await step(1);
  const hero = await position('approach');
  await page.mouse.click(hero.sx+580-hero.x,hero.sy+632-hero.y);
  await step(2);
  await page.waitForFunction(()=>window.fxFrames>0 && window.samples>0);
  await page.keyboard.down('d');
  await page.keyboard.press('Space');
  await page.keyboard.up('d');
  await step(3);
  await page.keyboard.press('e');
  await page.locator('.mentor').getByText('拾取手套').waitFor();
  await page.keyboard.press('e');
  await step(4);
  await page.keyboard.press('i');
  await page.getByText('一键整理').click();
  await page.locator('.bag-controls input').fill('手套');
  assert.equal(await page.locator('.bag-grid img').count(),1);
  await snap('inventory');
  await page.locator('.bag-grid img').first().dblclick();
  await page.keyboard.press('Escape');
  await step(5);
  await page.keyboard.press('k');
  await page.getByRole('button',{name:/升级技能/}).click();
  await page.keyboard.press('Escape');
  await step(6);
  await page.keyboard.press('m');
  await page.getByRole('button',{name:'第 1 层',exact:true}).click();
  await page.locator('.objective').waitFor();
  assert.equal(await page.locator('.mentor').count(),0);
  await page.keyboard.press('Tab');
  await page.locator('.survey').waitFor();
  await page.keyboard.press('Tab');
  await page.waitForTimeout(500);
  await snap('dungeon');
  console.log('Journey passed',await page.evaluate(()=>[window.samples,window.fxFrames]));
  await page.getByText('回城',{exact:true}).first().click();
  await page.getByText('设置 [O]').click();
  await page.getByText('重温新手引导').click();
  await step(0);
  await page.getByText('跳过',{exact:true}).click();
  await page.locator('.mentor').waitFor({state:'detached'});
  await frames(6);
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
    assert.equal(await page.locator('.hero-badge').innerText(),hud);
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
  for (const [n,width,height] of [[1,1024,600],[2,1440,900]]) {
    await page.getByText('角色选单',{exact:true}).click();
    await page.setViewportSize({width,height});
    await page.locator('.class-pick-card').nth(n).click();
    await page.getByText('创建新角色并立即启程').click();
    await step(0);
    await frames(6);
    const spawn = await position('new class '+n);
    assert.equal(spawn.x,580);
    assert.equal(spawn.y,460);
    const fxStart=await page.evaluate(()=>window.fxFrames);
    await page.mouse.click(spawn.sx,spawn.sy+172);
    await step(2);
    await page.waitForFunction(before=>window.fxFrames>before,fxStart);
    await snap('class'+n);
    await page.getByText('跳过',{exact:true}).click();
    await page.keyboard.press('o');
    await page.locator('.options-panel').waitFor();
    assert.equal(await page.locator('.loot-rule select').inputValue(),'2');
    await page.keyboard.press('Escape');
    console.log('Class passed',n,width,height);
  }
  assert.deepEqual(errors,[]);
} catch (e) {
  console.log('failed scene', (await page.locator('body').innerText()).slice(0,550));
  console.log(await page.evaluate(()=>[window.hero,window.samples,window.fxFrames]));
  throw e;
} finally { console.log('Browser errors',errors.slice(0,15));await browser.close(); }
