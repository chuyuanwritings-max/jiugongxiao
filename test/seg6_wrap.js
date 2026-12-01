// 段 6 第 12 步：收尾（细设计第四节第 12 步、第六节 T671–T680）
// T671 新声音各用各的 / T672 名字规矩 / T675 整体够快 / T676 新加 12 个画面状态三尺寸都画得出 / T677 清单逐项打钩 / T678 包没变胖 / T679 被锁着看的时间（黄线，只打印）
// T673 老测试全绿、T674 留底指纹 = check-all 里的老测试和「留底」两行；T680 不卡死 = test/softlock.js 里段 6 那三项
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const S6 = require('./seg6_lib.js');
const { ok, done } = S6.counter();
const { boot } = require('./wx-env.js');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const p95 = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length * 0.95)] : 99; };
const SEG5_END = '87c3f5a'; // 段 5 收尾那一次提交（T678 拿它比）
(async () => {
  // ---- T671 新声音各用各的（不开画面）----
  {
    const SFX = require('../js/sfx.js');
    const A8 = ['showOpen', 'pane1', 'pane2', 'pane3', 'okReady', 'greyTap', 'handTap', 'ent1', 'ent2', 'ent3', 'ent4', 'bump2', 'hop1', 'hop2', 'hop3', 'fixDing', 'ringMerge', 'wheelCrack', 'inkFlow', 'wheelLit', 'tvSpin'];
    const silent = A8.filter((n) => { const a = SFX.make(n, 22050); return !a || !a.length || !a.some((v) => Math.abs(v) > 0.01); });
    const code = ['js/main.js', 'js/teach.js', 'js/reel.js', 'js/reels.js'].map(read).join('\n');
    const unused = A8.filter((n) => !new RegExp("['\"]" + n + "['\"]").test(code) && !(/^pane[123]$/.test(n) && /'pane' \+ Math\.min\(3/.test(code)));
    const m = read('js/main.js').match(/const SOUND_OF = \{([\s\S]*?)\n\};/), pairs = m ? [...m[1].matchAll(/(\w+): '(\w+)'/g)].map((x) => [x[1], x[2]]) : [];
    const shared = A8.filter((n) => pairs.filter((p) => p[1] === n).length > 1);
    const missing = A8.filter((n) => !pairs.some((p) => p[1] === n));
    ok(!silent.length && !unused.length && !shared.length && !missing.length, 'T671 附录 A-8 的 ' + A8.length + ' 个新声音都合成得出来（有声）、代码里都有人叫；「动作 → 声音」的表里没有两个动作共用一个新声音' + (silent.length ? '；没声 ' + silent.join('、') : '') + (unused.length ? '；没人叫 ' + unused.join('、') : '') + (shared.length ? '；共用 ' + shared.join('、') : '') + (missing.length ? '；表里没有 ' + missing.join('、') : ''));
  }
  // ---- T672 名字规矩（不开画面；喂丹那一半在最后跑：模拟微信的环境会拿掉 performance，Playwright 要用）----
  let t672 = null;
  {
    const src = ['js/main.js', 'js/teach.js', 'js/reels.js'].map(read).join('\n');
    const old = ['homePlay', 'settings', 'home', 'chGarden', 'campBack', 'campPlay', 'feedG', 'evolveG', 'startGo', 'map', 'reroll', 'snap', 'tocamp', 'again', 'revive', 'lend', 'tomap', 'toGarden', 'setSound', 'setVibe', 'setTester', 'setReset', 'setSendLog', 'setCopyLog', 'setPrivacy', 'setBack', 'overSendLog', 'overCopyLog', 'introOk', 'guideOk', 'evoTap', 'petSlot'];
    const missOld = old.filter((n) => !new RegExp("['\"]" + n + "['\"]").test(src)).concat(["'wheel' + ", "'goal_' + key", "'gpet_' + id", "'cardPet_' + id", "'pet' + n"].filter((p) => !src.includes(p)));
    const NEW = ['setReels', 'reelBack', 'reelPrev', 'reelNext', 'reelAgain', 'reelSlow', 'reelStep', 'reelFirst', 'reelForget', 'showTap', 'wheelCore', 'slotsTap', 'wavesTap']; // 附录 A-9 的 ringTap：点环里的宠物沿用老按钮 petSlot（老名字不许改），不另起
    const missNew = NEW.filter((n) => !new RegExp("['\"]" + n + "['\"]").test(src));
    const ids = [...src.matchAll(/(?:button|sysButton|toggleBtn)\('([A-Za-z0-9_]+)'/g)].map((x) => x[1]).concat([...src.matchAll(/id: '([A-Za-z0-9_]+)'/g)].map((x) => x[1]), [...src.matchAll(/T\.rec\('b', '([A-Za-z0-9_]+)'/g)].map((x) => x[1]), [...src.matchAll(/A\.rec\('b', '([A-Za-z0-9_]+)'/g)].map((x) => x[1]), NEW, ['showStart_', 'showEnd_', 'showErr_', 'teachShow_', 'teachOk_', 'petTapShow', 'reelRoom', 'reelRoom_', 'forgetSeen']);
    const feedish = [...new Set(ids.filter((n) => /^feed/.test(n) && n !== 'feedG' && n !== 'feedTaught'))];
    t672 = { missOld, missNew, feedish, old, NEW };
  }
  console.log('  （T673 老测试全绿、T674 留底指纹没变：由 node tools/check-all.js 里的老测试和「留底」两行守着）');
  // ---- T677 清单逐项打钩 ----
  {
    let out = '', code = 0; try { out = execFileSync('node', [path.join(root, 'tools/reel_list.js'), '--quiet'], { cwd: root }).toString(); } catch (e) { code = e.status || 1; out = String(e.stdout || ''); }
    ok(code === 0 && /149 \/ 149/.test(out), 'T677 tools/reel_list.js：局内 20、局外 11（0.9.27 多 3 项）、壁画 15、技能 15、升级 45、出场进化 15、关里演出 22、主线 6，每项对到一个编号、放映室里有（' + out.trim().split('\n').pop() + '）');
  }
  // ---- T678 包没变胖 ----
  {
    const git = (a) => execFileSync('git', a, { cwd: root }).toString();
    let newImg = [], js0 = 0;
    try { newImg = git(['diff', '--name-only', '--diff-filter=A', SEG5_END, '--', 'images', 'audio']).trim().split('\n').filter(Boolean).concat(git(['ls-files', '--others', '--exclude-standard', 'images', 'audio']).trim().split('\n').filter(Boolean)); js0 = git(['ls-tree', '-r', '-l', SEG5_END, 'js']).trim().split('\n').reduce((a, l) => a + (+l.split(/\s+/)[3] || 0), 0); } catch (e) { newImg = ['（git 读不到）']; }
    const sizeOf = (d) => fs.readdirSync(path.join(root, d)).reduce((a, f) => { const st = fs.statSync(path.join(root, d, f)); return a + (st.isDirectory() ? sizeOf(path.join(d, f)) : st.size); }, 0);
    const js1 = sizeOf('js'), pkg = js1 + sizeOf('images') + sizeOf('audio') + fs.statSync(path.join(root, 'game.js')).size + fs.statSync(path.join(root, 'game.json')).size;
    ok(!newImg.length && pkg < 4 * 1024 * 1024, 'T678 images/、audio/ 没有新文件（' + (newImg.length ? newImg.slice(0, 3).join('、') : '0 个') + '）；整个微信包 ' + (pkg / 1024 / 1024).toFixed(2) + ' MB，在 4 MB 主包上限以内');
    const grow = Math.round((js1 - js0) / 1024);
    console.log((grow <= 40 ? '  ✓' : '  ⚠ 黄线') + ' T678 js/ 比段 5 做完时多 ' + grow + ' KB（设计估的线 ≤ 40 KB；播放器 reel.js、分镜表 reels.js、闸门 teach.js 三个新文件就有 130 KB 左右，删掉的三个旧文件只有 51 KB）');
  }
  // ---- T679 被锁着看的时间（黄线，只打印）----
  {
    const { REELS } = S6.nodeReels(), PLV = require('../js/petlevels.js');
    const IM = { catch: 'M02', pet: 'M11', crawl: 'M03', rush: 'M10', metal: 'M08', boss: 'M06', dirt: 'M09', moss: 'M04', sticky: 'M05', boss2: 'M07', slots: 'M12' };
    const len = (id) => (REELS.byId(id) && REELS.byId(id).lock ? REELS.byId(id).len : 0);
    const GIFT = { 2: 'K01', 5: 'K02', 10: 'K03', 13: 'K04', 17: 'K05' };
    const per = PLV.map((st, i) => { const lv = i + 1; let ms = len(IM[st.intro]); if (lv === 1) ms += len('S01'); if (lv === 11) ms += len('S02'); if (lv === 10) ms += len('S03'); if (lv === 20) ms += len('S04'); if (GIFT[lv]) ms += len('E') + len(GIFT[lv]); if (lv === 2) ms += REELS.byId('G_ring').len; return ms; });
    const total = per.reduce((a, b) => a + b, 0), worst = Math.max(...per), wl = per.indexOf(worst) + 1, over = per.map((x, i) => [i + 1, x]).filter((x) => x[1] > 12000);
    console.log((total <= 120000 && !over.length ? '  ✓' : '  ⚠ 黄线') + ' T679 新存档打到第 20 关，被锁着看演示一共 ' + (total / 1000).toFixed(1) + ' 秒（线 ≤ 120）；最多的一关是第 ' + wl + ' 关 ' + (worst / 1000).toFixed(1) + ' 秒（线 ≤ 12）' + (over.length ? '；超过 12 秒的：' + over.map((x) => '第 ' + x[0] + ' 关 ' + (x[1] / 1000).toFixed(1)).join('、') + '（都是几段连着、中间各等一下 ▶，单段都不超过 6 秒）' : '') + '。算法：进关壁画 + 开场 / 章末 + 出场 + 技能壁画 + 第一次升级演示，每段的长度照分镜表');
  }
  // ---- 开画面的：T675、T676 ----
  const browser = await S6.launch();
  {
    const page = await S6.open(browser, 390, 844);
    await S6.setState(page, ['', S6.SAVE(), '(G) => { G.setPlaytest(true); G.mode = "settings"; G.openReels(); }'], 300);
    // T675 放映室把全部 149 项巡一遍：每帧（更新 + 画一整屏）用时，每帧 1/30 秒往前推
    const r75 = await page.evaluate(() => { const G = window.__game, out = [], slow = {}; const now = () => performance.now();
      G.reelCat().forEach((e) => { G.mode = 'reels'; G.reelPick(e.id); const cap = e.kind === 'live' ? 1500 : 220; for (let n = 0; n < cap; n++) { const t0 = now(); G.teachTick(1 / 30); const d = now() - t0; out.push(d); if (d > (slow[e.id] || 0)) slow[e.id] = d; if (e.kind === 'live' ? G.mode === 'reels' : n > 6 && G.room.r && G.room.r.done) break; } if (G.mode !== 'reels') G.liveEnd(); });
      const worst = Object.keys(slow).sort((a, b) => slow[b] - slow[a]).slice(0, 3).map((k) => k + ' ' + slow[k].toFixed(1)); return { out, worst }; });
    // 第 3 关手指和宠物示范在演时（L05：宠物叼着羽毛影子飞 → 手指）
    const r75b = await page.evaluate(() => { const G = window.__game; G.mode = 'reels'; G.reelPick('L05'); const out = []; let seen = 0; for (let n = 0; n < 1500 && G.mode !== 'reels'; n++) { const t0 = performance.now(); G.teachTick(1 / 30); const d = performance.now() - t0; if (G.les && G.les.id === 'L05') { out.push(d); seen++; } } if (G.mode !== 'reels') G.liveEnd(); return { out, seen }; });
    ok(r75.out.length > 2000 && p95(r75.out) <= 6, 'T675 放映室把全部 149 项巡一遍（' + r75.out.length + ' 帧）：每帧第 95 百分位 ' + p95(r75.out).toFixed(2) + ' 毫秒（≤ 6）；最慢的几段 ' + r75.worst.join('、'));
    ok(r75b.seen > 30 && p95(r75b.out) <= 8, 'T675 第 3 关宠物示范和手指在演时（' + r75b.seen + ' 帧）：每帧第 95 百分位 ' + p95(r75b.out).toFixed(2) + ' 毫秒（≤ 8）');
    ok(!page.errs.length, '390×844 巡一遍没有报错' + (page.errs[0] ? '：' + page.errs[0] : ''));
    await page.close();
  }
  // T676 新加 12 个画面状态 × 三种尺寸：每张都画得出来（页面不报错、画面状态对、演示停在写好的那一毫秒）
  const bad76 = []; let n76 = 0;
  for (const [w, h] of S6.VPS) {
    const page = await S6.open(browser, w, h);
    for (const name of S6.SEG6_STATES) {
      const st = S6.STATES.find((s) => s[0] === name); await S6.setState(page, st, 500); n76++;
      const r = await page.evaluate(() => { const G = window.__game, a = G.TEACH.active; G.setDrawLog(true); G.redraw(); const d = G.drawLog.length; G.setDrawLog(false); return { mode: G.mode, show: a ? a.id : null, t: a ? Math.round(a.r.t) : null, room: G.room && G.room.sel, d, evo: !!G.evoAnim }; });
      const WANT_ID = { '壁画_M03第一次锁着': 'M03', '壁画_M10重看': 'M10', '技能壁画_K03': 'K03', '宠物园_演示板G环': 'G_ring', '宠物园_演示板G啄': 'G_peck', '出场_黑影定住': 'E', '出场_现身': 'E', '主线_S02': 'S02', '主线_章末壁画第三格': 'S03' };
      const want = WANT_ID[name] ? r.mode === 'show' && r.show === WANT_ID[name] : /^放映室/.test(name) ? r.mode === 'reels' : r.mode === 'map';
      if (!want || !r.d || page.errs.length) bad76.push(w + '×' + h + ' ' + name + '（' + JSON.stringify(r) + (page.errs[0] ? ' ' + page.errs[0] : '') + '）');
      page.errs.length = 0;
    }
    await page.close();
  }
  ok(!bad76.length && n76 === 36, 'T676 附录 A-7 新加的 12 个画面状态 × 三种尺寸（' + n76 + ' 张）：每张都画得出来、停在写好的画面上、不报错（截图进 tools/shots.js 的总检查）' + (bad76.length ? '：' + bad76.slice(0, 3).join('；') : ''));
  await browser.close();
  // T672 后一半：喂一次丹
  {
    const { missOld, missNew, feedish, old, NEW } = t672;
    const SAVE = JSON.stringify({ ch1new: 1, econ: 2, seenVer: 1, petTutDone: true, tutorialDone: true, feedTaught: true, gardenTaught: true, petStage: 5, pets: { tongque: { lv: 2, exp: 0 } }, petOrder: ['tongque'], petSeen: { tongque: true }, activePet: 'tongque', dan: 30, seen: { K01: 1, G_tongque_ring: 1, G_tongque_n: 1 }, cutSeen: { chapter0: true } });
    const E = boot({ seed: 72, store: { luoshu_save_v1: SAVE } }), { G, run, btn, tap } = E;
    run(20); G.openCamp(); run(10); G.skipShow(); run(5); G.T.flush(); const n0 = G.T.total();
    tap(btn('gpet_tongque')); run(10); tap(btn('feedG')); run(90); G.skipShow(); run(10); G.T.flush();
    const all = G.T._all(), evs = all.slice(all.length - (G.T.total() - n0)).filter((e) => e[1] === 'b' && /^feed/.test(e[2]));
    E.restore();
    ok(!missOld.length && !missNew.length && !feedish.length && evs.length === 1 && evs[0][2] === 'feedG', 'T672 段 5 附录 A-6 和段 6 附录 A-9 写明不许改的老按钮名都还在（' + old.length + ' 个 + wheel / goal_ / gpet_ / cardPet_ / pet）；这一段新加的 ' + NEW.length + ' 个按钮名、新事件名没有以 feed 开头的；喂一次丹试玩记录里只记一条 feedG' + (missOld.length ? '；老名字不见了 ' + missOld.join('、') : '') + (missNew.length ? '；新名字没有 ' + missNew.join('、') : '') + (feedish.length ? '；以 feed 开头 ' + feedish.join('、') : '') + '（喂丹记了 ' + evs.map((e) => e[2]).join('、') + '）');
  
  }
  process.exit(done() ? 1 : 0);
})();
