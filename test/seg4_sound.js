// 段 4 第 11 步（细设计第三节第 20 项，第四节 T415）：背景乐放对——第 1–20 关逐关进一次，查「想放的是哪一首」= 表（普通 / 难关 / 头目 / 冲锋 × 第一、二章）；
// 第三章起没有文件走代码合成；文件读不到（网页 file:// 打开就读不到）退回合成、不报错；冲锋关整屏闪跟文件曲子的拍子
const path = require('path');
const { chromium } = require('/Users/chuyuannc/Downloads/Cursor/Kira/06_游戏设计/node_modules/playwright');
const url = 'file://' + path.join(__dirname, '..', 'preview.html');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(url); await page.waitForTimeout(300);
  await page.mouse.click(200, 400); // 网页要碰一下屏幕才开得了声音
  const got = await page.evaluate(() => {
    const G = window.__game, out = [];
    G.setSave({ petTutDone: true, tutorialDone: true, petStage: 20, pets: { tongque: { lv: 3, exp: 0 } }, petOrder: ['tongque'], activePet: 'tongque' });
    for (let i = 0; i < G.PLV.length; i++) { G.musicFor(i); const st = G.PLV[i], tier = st.rush ? 3 : st.goal && st.goal.boss ? 2 : st.hard ? 1 : 0; out.push({ i, want: Math.floor(i / 10) + 1 + '_' + tier, got: G.bgm.wanted() }); }
    return out;
  });
  const bad = got.filter((x) => x.want !== x.got);
  const files = { '1_0': 'bgm_c1_t0', '1_1': 'bgm_c1_t1', '1_2': 'bgm_c1_t2', '1_3': 'bgm_c1_t3', '2_0': 'bgm_c2_t0', '2_1': 'bgm_c2_t1', '2_2': 'bgm_c2_t2', '2_3': 'bgm_c2_t3' };
  const mf = await page.evaluate(() => window.__game.bgm.file.MANIFEST);
  ok(!bad.length && got.length === 20, 'T415 第 1–20 关逐关想放的那首都对（第 3 关 ' + got[2].got + '、第 5 关难关 ' + got[4].got + '、第 7 关冲锋 ' + got[6].got + '、第 10 关头目 ' + got[9].got + '、第 16 关冲锋 ' + got[15].got + '、第 20 关头目 ' + got[19].got + '）' + (bad.length ? '：' + bad.slice(0, 4).map((x) => '第 ' + (x.i + 1) + ' 关想放 ' + x.got + '、应该 ' + x.want).join('；') : ''));
  ok(Object.keys(files).every((k) => mf[k] && mf[k].file === files[k] + '.mp3'), '8 首的键和文件对得上（' + Object.keys(files).join('、') + '）');
  const ch3 = await page.evaluate(() => { const B = window.__game.bgm; B.play(3, 0); return { has: B.file.has(3, 0), last: B.log[B.log.length - 1] }; });
  ok(!ch3.has && ch3.last && ch3.last.src === 'synth', '第三章起没有文件：走代码合成');
  await page.evaluate(() => { window.__game.bgm.play(1, 0); });
  await page.waitForTimeout(800);
  const fb = await page.evaluate(() => { const B = window.__game.bgm; return { log: B.log.slice(-4), playing: B.playing() }; });
  ok(fb.log.some((x) => x.key === '1_0' && x.src === 'synth'), '文件读不到（file:// 打开）：退回代码合成（' + fb.log.map((x) => x.key + ' ' + x.src).join('、') + '）');
  // 拍子：manifest 里冲锋曲有 bpm、beat0（量出来的）
  ok(mf['1_3'].bpm > 0 && mf['2_3'].bpm > 0 && mf['1_3'].beat0 >= mf['1_3'].loopStart, '两首冲锋曲都写了每分钟几拍、第一拍在第几秒（' + mf['1_3'].bpm + ' / ' + mf['2_3'].bpm + '），整屏闪跟它走');
  ok(!errs.length, '不报错' + (errs.length ? '：' + errs.slice(0, 2).join(' | ') : ''));
  console.log(pass + ' 项通过，' + fail + ' 项没过');
  await browser.close(); process.exit(fail ? 1 : 0);
})();
