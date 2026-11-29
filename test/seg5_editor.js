// 段 5：共用界面编辑器（../../00_界面编辑器）冒烟——九宫捉妖七页全部能拖（11 个画面，每个画面都有零件框）；经典数独的编辑器照旧开得起来、有框、不报错（T509 后半）
// 只开、只看，不点保存（不写任何文件）
const path = require('path'), { spawn } = require('child_process');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
const SERVER = path.join(__dirname, '..', '..', '..', '00_界面编辑器', 'server.js');
function start(game, port) {
  return new Promise((res) => { const p = spawn('node', [SERVER, game, '--port', String(port), '--no-open'], { stdio: ['ignore', 'pipe', 'pipe'] }); let done = false; const go = () => { if (!done) { done = true; res(p); } }; p.stdout.on('data', go); setTimeout(go, 1500); });
}
(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  for (const [name, game, port, want] of [['九宫捉妖', path.join(__dirname, '..'), 8797, 11], ['经典数独', path.join(__dirname, '..', '..', '..', '经典数独', '原型'), 8798, 0]]) {
    const srv = await start(game, port);
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } }); const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
    try {
      await page.goto('http://127.0.0.1:' + port + '/preview.html?edit&dev=normal'); await page.waitForTimeout(1500);
      const scenes = await page.evaluate(() => [...document.querySelectorAll('#uied-panel h2 + .row')[0].querySelectorAll('button')].map((b) => b.textContent));
      const boxes = [];
      for (let i = 0; i < scenes.length; i++) { await page.evaluate((i) => document.querySelectorAll('#uied-panel h2 + .row')[0].querySelectorAll('button')[i].click(), i); await page.waitForTimeout(700); boxes.push(await page.$$eval('.uied-box', (b) => b.length)); }
      const noComment = !scenes.some((s) => /只能评论/.test(s));
      ok(scenes.length >= (want || 1) && boxes.every((n, i) => n > 0 || /只能评论/.test(scenes[i])) && (!want || noComment) && !errs.length, name + ' 编辑器开得起来：' + scenes.length + ' 个画面，每个画面都有能拖的零件框（' + boxes.join('、') + '）' + (want ? '，没有「只能评论」' : '') + (errs.length ? '；报错：' + errs[0] : ''));
    } catch (e) { ok(false, name + ' 编辑器：' + e.message.split('\n')[0]); }
    await page.close(); srv.kill();
  }
  await browser.close();
  console.log(pass + ' 项通过，' + fail + ' 项没过');
  process.exit(fail ? 1 : 0);
})();
