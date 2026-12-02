// 段 7（台账 R-203，全量设计第 264 条）：uplink.js 的 FIELDS 冻结。字段名、类型（数 / 字）、顺序、事件的先后，和 test/fields_snapshot.json 一字不差，改了就红。
// 为什么：We 分析后台的事件属性建好就不能改名改类型（改了覆盖原来的数据、事件变回「未测试」）。要多记东西只用 n1 / n2 / s1 备用位（格式 test/uplink_spare.md）。
// 查三处：① js/uplink.js 源码里那段 FIELDS；② 真装上模块拿到的 FIELDS 和 SPEC（照字段表整理用的）；③ preview.html 包里打进去的那段。
// 用法：node test/fields_freeze.js
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓ ' + m); } else { fail++; console.log('✗ ' + m); } };

const snap = JSON.parse(fs.readFileSync(path.join(__dirname, 'fields_snapshot.json'), 'utf8'));
const want = snap.FIELDS;
const block = (txt) => { const m = String(txt).match(/const FIELDS = (\{[\s\S]*?\n\});/); return m ? m[1] : null; };
const parse = (b) => { try { return Function('"use strict"; return (' + b + ');')(); } catch (e) { return null; } };
function diff(got) {
  if (!got) return ['没找到 FIELDS'];
  const out = [];
  const ek = Object.keys(want), gk = Object.keys(got);
  if (ek.join() !== gk.join()) out.push('事件变了：' + gk.join(',') + '（应为 ' + ek.join(',') + '）');
  ek.forEach((e) => {
    if (got[e] === want[e]) return;
    const a = String(want[e] || '').split(' '), b = String(got[e] || '').split(' ');
    const i = a.findIndex((x, n) => x !== b[n]);
    out.push(e + ' 第 ' + (i < 0 ? a.length + 1 : i + 1) + ' 个：应为 ' + (a[i] || '（没有）') + '，现在 ' + (b[i < 0 ? a.length : i] || '（没有）'));
  });
  return out;
}

// ① 源码
const src = fs.readFileSync(path.join(ROOT, 'js', 'uplink.js'), 'utf8');
const d1 = diff(parse(block(src)));
ok(!d1.length, 'F1 js/uplink.js 的 FIELDS 和快照一字不差（' + Object.keys(want).map((e) => e + ' ' + want[e].split(' ').length).join(' / ') + '）' + (d1.length ? '：' + d1.join('；') : ''));
// 快照本身：四个事件都留着 n1、s1（level_end、session_end 还有 n2），类型对
const spareOk = Object.keys(want).every((e) => / n1数( |$)/.test(want[e])) && / n2数 s1字$/.test(want.level_end) && / n2数 s1字$/.test(want.session_end) && / s1字$/.test(want.pet_event);
ok(spareOk, 'F2 快照里备用位齐：四个事件都有 n1（数），level_end / session_end 有 n2（数）、s1（字），pet_event 有 s1（字）');

// ② 装上模块
global.wx = { getStorageSync: () => '', setStorageSync: () => {}, createCanvas: () => ({ getContext: () => ({}) }) };
const UP = require(path.join(ROOT, 'js', 'uplink.js'));
const d2 = diff(UP.FIELDS);
const specOk = Object.keys(want).every((e) => UP.SPEC[e] && UP.SPEC[e].map(([k, n]) => k + (n ? '数' : '字')).join(' ') === want[e]);
ok(!d2.length && specOk, 'F3 装上模块拿到的 FIELDS、SPEC 和快照一样（上报时照它整理字段，顺序、类型都不变）' + (d2.length ? '：' + d2.join('；') : specOk ? '' : '：SPEC 对不上'));

// ③ 包
const html = fs.readFileSync(path.join(ROOT, 'preview.html'), 'utf8');
const d3 = diff(parse(block(html)));
ok(!d3.length, 'F4 preview.html 包里的 FIELDS 和快照一样' + (d3.length ? '：' + d3.join('；') : ''));

// ④ 自己会不会抓：改一个字段的类型、调一下顺序、加一个字段，都得报出来
const bad1 = Object.assign({}, want, { level_end: want.level_end.replace('lv数', 'lv字') });
const bad2 = Object.assign({}, want, { game_err: want.game_err.replace('where字 msg字', 'msg字 where字') });
const bad3 = Object.assign({}, want, { pet_event: want.pet_event + ' n2数' });
ok(diff(bad1).length && diff(bad2).length && diff(bad3).length, 'F5 检查自己灵：改类型、调顺序、加字段都报得出来（' + [bad1, bad2, bad3].map((b) => diff(b)[0]).join('；') + '）');

console.log('\n' + pass + ' 项通过，' + fail + ' 项没过');
process.exit(fail ? 1 : 0);
