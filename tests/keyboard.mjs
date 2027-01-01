import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({channel:'chrome',headless:true});
try {
  const page = await browser.newPage({viewport:{width:1366,height:768}});
  const errors = [];
  page.on('pageerror', e=>errors.push(e.message));
  await page.route('https://**', route => route.abort());
  await page.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      if (args.length === 9 && args[0].src?.includes('/assets/heroes/') && this.canvas.classList.contains('game-canvas')) {
        window.hero = {x:args[5]+args[7]/2, y:args[6]+args[8]-14, frame:(window.hero?.frame||0)+1};
      }
      return draw.apply(this,args);
    };
  });
  await page.goto('http://127.0.0.1:8080/?keys=1');
  await page.click('#btn-enter-abyss');
  await page.waitForFunction(()=>window.hero?.frame>3);
  const hero = () => page.evaluate(()=>window.hero);
  const frames = async n => page.waitForFunction(f=>window.hero.frame>=f,(await hero()).frame+n);
  const synthetic = (type, init)=>page.evaluate(([type,init])=>{
    document.activeElement.dispatchEvent(new KeyboardEvent(type,{...init,bubbles:true,cancelable:true}));
  },[type,init]);
  for (const [key,axis,sign] of [
    ['w','y',-1],['s','y',1],['a','x',-1],['d','x',1],
    [{key:'Process',isComposing:true,code:'KeyA'},'x',-1],
    [{key:'Process',isComposing:true,code:'KeyD'},'x',1],
    ['ArrowUp','y',-1],['ArrowDown','y',1],['ArrowLeft','x',-1],['ArrowRight','x',1],
    [{key:'Process',isComposing:true,code:'ArrowDown'},'y',1]
  ]) {
    const before = await hero();
    if (typeof key==='string') await page.keyboard.down(key);
    else await synthetic('keydown',key);
    await frames(4);
    const after = await hero();
    if (typeof key==='string') await page.keyboard.up(key);
    else await synthetic('keyup',key);
    console.log(JSON.stringify(key), axis, before[axis], after[axis]);
    assert.ok((after[axis]-before[axis])*sign>0);
    await frames(2);
    const released=await hero();
    await frames(3);
    assert.equal((await hero())[axis],released[axis]);
  }
  await page.keyboard.down('w');
  await page.keyboard.down('d');
  const start = await hero();
  await frames(3);
  const end = await hero();
  assert.ok(end.x>start.x && end.y<start.y);
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await frames(2);
  const stopped=await hero();
  await frames(3);
  assert.equal((await hero()).x,stopped.x);
  assert.equal((await hero()).y,stopped.y);
  await page.keyboard.up('w');
  await page.keyboard.up('d');
  await page.keyboard.press('o');
  await page.locator('.options-panel').waitFor();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('w');
  await page.keyboard.press('Escape');
  await frames(4);
  assert.equal((await hero()).y,stopped.y);
  await page.getByRole('button',{name:'关闭按键检测'}).click();
  assert.equal(await page.locator('[data-testid="movement-check"]').count(),0);
  // Verify the normal entry without the input diagnostics enabled.
  await page.goto('http://127.0.0.1:8080/');
  await page.click('#btn-enter-abyss');
  await page.waitForFunction(()=>window.hero?.frame>3);
  const origin=await hero();
  await page.keyboard.down('a');
  await page.keyboard.down('ArrowLeft');
  await frames(3);
  await page.keyboard.up('ArrowLeft');
  const midway=await hero();
  await frames(3);
  assert.ok(midway.x<origin.x && (await hero()).x<midway.x);
  await page.keyboard.up('a');
  await page.keyboard.press('i');
  await page.locator('.bag-grid').waitFor();
  const input=page.getByPlaceholder('装备名称');
  {
    await input.click();
    await page.keyboard.type('wasd');
    assert.equal(await input.inputValue(),'wasd');
  }
  await page.keyboard.press('Escape');
  await frames(3);
  await page.keyboard.press('F3');
  await page.locator('.perf-readout').waitFor();
  await page.keyboard.press('o');
  await page.getByLabel('帧率上限').selectOption('30');
  await page.getByLabel('画质上限').selectOption('1');
  await page.getByLabel('渲染分辨率').selectOption('960');
  await page.keyboard.press('Escape');
  await frames(3);
  await page.reload();
  const dl=page.waitForEvent('download');
  await page.getByText('导出文件',{exact:true}).click();
  const file=await dl;
  assert.match(file.suggestedFilename(),/\.abyss$/);
  await page.click('#btn-enter-abyss');
  await page.locator('.perf-readout').waitFor();
  await page.keyboard.press('o');
  assert.equal(await page.getByLabel('帧率上限').inputValue(),'30');
  assert.equal(await page.getByLabel('画质上限').inputValue(),'1');
  assert.equal(await page.getByLabel('渲染分辨率').inputValue(),'960');
  assert.deepEqual(errors,[]);
  console.log('Movement checks passed');
} finally { await browser.close(); }
