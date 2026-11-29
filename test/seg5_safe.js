// 段 5 第 1 步：安全区地基（细设计第四节 T501、T503、T504、T505；T502 胶囊挪位在 seg5_layout.js 的总检查里跑）
// T501 预览里永远有胶囊：三种尺寸打开预览，游戏读到的胶囊 = 第二节那张表；内容顶 = 胶囊底 + 8
// T503 底下横杠不放东西：390×844 上，离底 34 像素以内没有按钮、计数器
// T504 盘面一格没变：格子大小、盘面大小和段 4 一样；390×844 上盘面上移 16，另两种 0
// T505 顶边不串味：先打一关再回各页，和直接开各页，按钮的位置逐个相等
const L5 = require('./seg5_lib.js');
const { ok, done } = L5.counter();
// 段 4 结束时（0.9.25 + 段 4）带宠物的关：格子大小、盘面左上角
const SEG4 = { '375x667': { cell: 32, by: 170, bx: 44 }, '390x844': { cell: 41, by: 206, bx: 11 }, '412x915': { cell: 43, by: 226, bx: 13 } };
(async () => {
  const browser = await L5.launch();
  for (const [w, h] of L5.VPS) {
    const key = w + 'x' + h, page = await L5.open(browser, w, h);
    const s = await page.evaluate(() => { const G = window.__game; return { cap: G.capsule, safe: G.safe, top: G.contentTop(), bottom: G.contentBottom() }; });
    const want = L5.CAPS[key];
    ok(JSON.stringify(s.cap) === JSON.stringify(want.capsule) && s.safe.top === want.top && s.safe.bottom === want.bottom, key + ' T501 游戏读到的胶囊、状态栏、底部横杠 = 表里的（' + JSON.stringify(s.cap) + '）');
    ok(s.top === want.capsule.bottom + 8 && s.bottom === h - Math.max(want.bottom, 8), key + ' T501 内容顶 = 胶囊底 + 8（' + s.top + '），内容底 = 屏高 − max(横杠, 8)（' + s.bottom + '）');
    // T504
    await L5.setState(page, ['', L5.SAVE(), '(G) => { G.newPetLevel(11); G.skipCuts(); G.mode = "play"; }'], 600);
    const Lr = await page.evaluate(() => Object.assign({}, window.__game.L));
    const s4 = SEG4[key], dy = key === '390x844' ? -16 : 0;
    ok(Lr.cell === s4.cell && Lr.bx === s4.bx && Lr.by === s4.by + dy, key + ' T504 格子 ' + Lr.cell + '（段 4 ' + s4.cell + '）、盘面上沿 ' + Lr.by + '（段 4 ' + s4.by + '，该挪 ' + dy + '）');
    // T503（390×844）：关里、主菜单、设置的按钮都不进底部横杠
    if (key === '390x844') {
      const bad = [];
      for (const st of [['关里', '(G) => { G.newPetLevel(11); G.skipCuts(); G.mode = "play"; G.g.someBlocked = () => true; }'], ['主菜单', '(G) => { G.mode = "home"; }'], ['设置', '(G) => { G.mode = "settings"; }']]) {
        await L5.setState(page, [st[0], L5.SAVE(), st[1]], 500);
        const bs = await page.evaluate(() => window.__game.buttons());
        bs.forEach((b) => { if (b.y + b.h > h - 34 + 0.5) bad.push(st[0] + ' ' + b.id); });
      }
      ok(!bad.length, key + ' T503 离底 34 像素以内没有按钮（笔、换一组都贴内容底）' + (bad.length ? '：' + bad.join('、') : ''));
    }
    // T505：直接开 vs 打过一关再开
    const pos = async () => { const out = {}; for (const m of ['home', 'map', 'camp', 'settings']) { await page.evaluate((m) => { const G = window.__game; if (m === 'camp') G.openCamp(); else G.mode = m; }, m); await page.waitForTimeout(250); const bs = await page.evaluate(() => window.__game.buttons().filter((b) => !/^gpet_/.test(b.id))); bs.forEach((b) => { out[m + ':' + b.id] = [b.x, b.y, b.w, b.h].map((v) => Math.round(v * 10) / 10).join(','); }); } return out; };
    await page.close();
    const p1 = await L5.open(browser, w, h); const page1 = p1;
    await page1.evaluate((sv) => { const G = window.__game; G.setSave(JSON.parse(sv)); }, JSON.stringify(L5.SAVE()));
    const a = await (async () => { const pg = page1; const out = {}; for (const m of ['home', 'map', 'camp', 'settings']) { await pg.evaluate((m) => { const G = window.__game; if (m === 'camp') G.openCamp(); else G.mode = m; }, m); await pg.waitForTimeout(250); (await pg.evaluate(() => window.__game.buttons().filter((b) => !/^gpet_/.test(b.id)))).forEach((b) => { out[m + ':' + b.id] = [b.x, b.y, b.w, b.h].map((v) => Math.round(v * 10) / 10).join(','); }); } return out; })();
    await page1.evaluate(() => { const G = window.__game; G.newPetLevel(13); G.skipCuts(); G.mode = 'play'; });
    await page1.waitForTimeout(500);
    const b = await (async () => { const pg = page1; const out = {}; for (const m of ['home', 'map', 'camp', 'settings']) { await pg.evaluate((m) => { const G = window.__game; if (m === 'camp') G.openCamp(); else G.mode = m; }, m); await pg.waitForTimeout(250); (await pg.evaluate(() => window.__game.buttons().filter((b) => !/^gpet_/.test(b.id)))).forEach((b) => { out[m + ':' + b.id] = [b.x, b.y, b.w, b.h].map((v) => Math.round(v * 10) / 10).join(','); }); } return out; })();
    const diff = Object.keys(a).filter((k) => a[k] !== b[k]);
    ok(Object.keys(a).length > 8 && !diff.length, key + ' T505 打过一关再回主菜单、章页、宠物园、设置：' + Object.keys(a).length + ' 个按钮位置都没变' + (diff.length ? '：' + diff.slice(0, 4).map((k) => k + ' ' + a[k] + ' → ' + b[k]).join('；') : ''));
    ok(!p1.errs.length && !page.errs.length, key + ' 没有报错' + (p1.errs[0] ? '：' + p1.errs[0] : ''));
    await page1.close();
  }
  await browser.close();
  process.exit(done() ? 1 : 0);
})();
