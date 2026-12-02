// 段 7（台账 R-201，全量设计第 262 条）：提审版收起「复制文字」「把试玩记录发给 Cc」，体验版留着。
// 试玩版 / 正式版怎么分：js/main.js 里 `let PLAYTEST = true`（体验版）；提审前改成 false（台账 R-163，那一步还没做）。测试里用 G.setPlaytest() 两种都跑。
// 每种都看三页：结算（赢）、结算（输）、设置。查按钮表里有没有这四个按钮，也查画到屏幕上的字。
// 用法：node test/release_buttons.js
const { boot } = require('./wx-env.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };
const LOG_BTNS = { overWin: ['overSendLog', 'overCopyLog'], overLose: ['overSendLog', 'overCopyLog'], settings: ['setSendLog', 'setCopyLog'] };
const WANT_MODE = { overWin: 'over', overLose: 'over', settings: 'settings' };

// 摆到这一页，跳过盖上来的壁画 / 教学，等板子升好；返回 { mode, ids, texts }
function scene(E, key) {
  globalThis.__app.editorScenes.find((s) => s.key === key).go();
  for (let i = 0; i < 8; i++) { E.G.skipShow(); if (E.G.CUT.clear) E.G.CUT.clear(); E.run(60); }
  E.run(60);
  const texts = E.frameDrawn().map((d) => d.s);
  return { mode: E.G.mode, ids: E.G.buttons().map((b) => b.id), texts };
}

for (const [name, pt] of [['体验版（PLAYTEST = true）', true], ['提审版（PLAYTEST = false）', false]]) {
  const E = boot({ seed: 5 });
  E.G.setPlaytest(pt);
  for (const key of Object.keys(LOG_BTNS)) {
    const s = scene(E, key);
    const has = LOG_BTNS[key].filter((id) => s.ids.includes(id));
    const words = s.texts.filter((t) => t.includes('复制文字') || t.includes('发给 Cc'));
    if (pt) ok(s.mode === WANT_MODE[key] && has.length === 2 && words.length >= 2, name + ' ' + key + '：两个按钮都在（' + has.join('、') + '），屏幕上写着「' + words.join('」「') + '」');
    else ok(s.mode === WANT_MODE[key] && has.length === 0 && words.length === 0, name + ' ' + key + '：两个按钮都没有，屏幕上也没有「复制文字」「发给 Cc」（按钮 ' + s.ids.join(',') + '）' + (s.mode !== WANT_MODE[key] ? '（没摆到这一页：' + s.mode + '）' : ''));
  }
  // 体验版点「复制文字」：走剪贴板（真微信里被拦就走分段弹窗，test/wx-copy.js 专门测）；提审版连点的地方都没有
  if (pt) {
    scene(E, 'settings');
    E.env.clip = null; E.tap(E.btn('setCopyLog')); E.run(3);
    ok(typeof E.env.clip === 'string' && E.env.clip.length > 0, name + '：设置里点「复制文字」照旧能复制（' + (E.env.clip || '').length + ' 字）');
  }
  E.restore();
}

console.log('\n' + pass + ' 项通过，' + fail + ' 项没过');
process.exit(fail ? 1 : 0);
