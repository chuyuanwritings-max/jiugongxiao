// 段 4 第 10 步（细设计第三节第 13–15 项，第四节 T417）：宠物画法表齐全、贴图能直接换
// 15 个样子都有一行；每个样子在 24、46、96、240 像素各画一次不报错；随便塞一张图进贴图槽，画出来的就是那张图。墨怪、头目也有一张同样的表
const path = require('path');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
const url = 'file://' + path.join(__dirname, '..', 'preview.html');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(url); await page.waitForTimeout(300);
  const r = await page.evaluate(() => {
    const G = window.__game, A = G.ART, ids = Object.keys(G.PG.PETS), rows = Object.keys(A.PET_ART);
    const missing = ids.filter((id) => !A.PET_ART[id]), bad = [];
    const cv = document.createElement('canvas'); cv.width = 300; cv.height = 300; const c = cv.getContext('2d');
    for (const id of rows) for (const sz of [24, 46, 96, 240]) { try { c.clearRect(0, 0, 300, 300); A.drawPet(c, id, 150, 150, sz, 'idle'); A.drawPet(c, id, 150, 150, sz, 'sil'); A.drawPet(c, id, 150, 150, sz, 'hop', 0.5); } catch (e) { bad.push(id + '@' + sz + '：' + e.message); } }
    const stages = {}; rows.forEach((id) => { const d = A.PET_ART[id]; stages[d.elem] = (stages[d.elem] || []).concat(d.stage); });
    const threeEach = Object.keys(stages).length === 5 && Object.values(stages).every((a) => a.slice().sort().join() === '1,2,3');
    // 贴图槽：塞一张纯色的图，画出来就是那张图
    const img = document.createElement('canvas'); img.width = 64; img.height = 64; const ic = img.getContext('2d'); ic.fillStyle = 'rgb(10,200,30)'; ic.fillRect(0, 0, 64, 64);
    A.setImg('tongque', img); c.clearRect(0, 0, 300, 300); A.drawPet(c, 'tongque', 150, 150, 96, 'idle'); const px = c.getImageData(150, 150, 1, 1).data; A.setImg('tongque', null);
    c.clearRect(0, 0, 300, 300); A.drawPet(c, 'tongque', 150, 150, 96, 'idle'); const px2 = c.getImageData(150, 150, 1, 1).data;
    const mons = Object.keys(A.MON_ART);
    return { rows: rows.length, missing, bad, threeEach, px: Array.from(px), px2: Array.from(px2), mons };
  });
  ok(r.rows === 15 && !r.missing.length, 'T417 宠物画法表 15 行，五只 × 三个样子都有' + (r.missing.length ? '（缺 ' + r.missing.join('、') + '）' : ''));
  ok(r.threeEach, '每个五行都正好有小时候 / 长大 / 完全体三个样子');
  ok(!r.bad.length, 'T417 每个样子在 24、46、96、240 像素画站着、黑影、跳都不报错' + (r.bad.length ? '：' + r.bad.slice(0, 3).join('；') : ''));
  ok(r.px[0] === 10 && r.px[1] === 200 && r.px[2] === 30, 'T417 塞一张图进贴图槽，画出来就是那张图（正中间取到 ' + r.px.slice(0, 3).join(',') + '）');
  ok(!(r.px2[0] === 10 && r.px2[1] === 200), '拿掉图以后又回到代码画的');
  ok(['ink', 'moss', 'sticky', 'boss_spit', 'boss_mud'].every((k) => r.mons.includes(k)), '墨怪、头目也有一张同样的表（' + r.mons.join('、') + '）');
  ok(!errs.length, '没有报错' + (errs.length ? '：' + errs.slice(0, 2).join(' | ') : ''));
  console.log(pass + ' 项通过，' + fail + ' 项没过');
  await browser.close(); process.exit(fail ? 1 : 0);
})();
