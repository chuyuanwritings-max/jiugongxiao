// 段 5 第 2 步（细设计第二节第 3 条、附录 A-2）：把 Cc 0.9.5 在编辑器里摆的 layout.json（version 1，旧算法）换成布局表 2.0（version 2）。
// 用法：node tools/layout_v1to2.js        只换一次：已经是 2 就什么都不做
// home.main（主菜单的大按钮）→ home.play：用旧公式算出它在 390×844 上的屏幕位置，再用新公式反推，位置不变（T509 差 ≤ 1）。
// 另外 5 个（主菜单底栏、章页的头目卡 / 先练谁 / 继续 / 底栏）对应的零件这一段没有了或者换了排法：原样存进 tools/layout.v1.bak.json，不再生效，段 8 一起重摆。
// （备份放在 tools/ 里：微信打包本来就不带 tools 文件夹，不用改 project.config.json）
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), file = path.join(root, 'layout.json'), bak = path.join(__dirname, 'layout.v1.bak.json');
const LY = require('../js/layout.js');
function convert(old) {
  if (!old || old.version === LY.VERSION) return null;
  const els = old.elements || {}, out = {}, keep = {};
  // 旧算法在 390×844 上（REF 就是 390×844：顶 34、底 844）是原样的数
  LY.setSafe(390, 844, { top: 47, bottom: 34, capsule: { left: 296, top: 51, right: 383, bottom: 83 } });
  Object.keys(els).forEach((id) => {
    if (id === 'home.main') { const e = els[id], r = { x: e.x, y: e.y, w: e.w, h: e.h }; const d = LY.toDesign('home.play', r); out['home.play'] = { x: Math.round(d.x * 10) / 10, y: Math.round(d.y * 10) / 10, w: Math.round(d.w * 10) / 10, h: Math.round(d.h * 10) / 10 }; }
    else keep[id] = els[id];
  });
  return { layout: { version: LY.VERSION, elements: out }, bak: { version: old.version || 1, note: '段 5 换布局表 2.0 时存下的 Cc 0.9.5 摆过的位置（对应的零件没了或换了排法，不再生效；段 8 在编辑器里一起重摆时参考）', elements: keep } };
}
if (require.main === module) {
  const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  const r = convert(old);
  if (!r) { console.log('layout.json 已经是 version ' + LY.VERSION + '（或没有），不用换'); process.exit(0); }
  fs.writeFileSync(file, JSON.stringify(r.layout, null, 2) + '\n');
  if (Object.keys(r.bak.elements).length) fs.writeFileSync(bak, JSON.stringify(r.bak, null, 2) + '\n');
  console.log('换好了：' + JSON.stringify(r.layout.elements) + '；备份 ' + Object.keys(r.bak.elements).join('、') + ' → tools/layout.v1.bak.json');
}
module.exports = { convert };
