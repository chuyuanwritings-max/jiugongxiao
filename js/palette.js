// 色表（段 4 第 1 步，细设计 ../九宫捉妖_段4画面地基细设计_Fable_20261129.md 第二节、附录 A-1）
// 全游戏的颜色只从这里取：《双城之战》色板 B 的 16 个色（设计稿/配色调研/双城之战配色调研_0.2.html 原样抄）+ 按固定比例兑出来的色。
// 只有这个文件里许出现色号和 rgb 运算（tools/colorscan.js 查，check-all 的 T401）。不依赖别的文件，Node 里也能读。
// 红只有一个意思：火（一尾狐一家、火色方块）。紫粉归墨怪一家。「不行」只用灰。
const BASE = { dark: '#1A1412', line: '#0E0A09', cream: '#F2EEE4', brass: '#9A6C32' };
// 序号就是方块颜色编号：0 金 1 土 2 木 3 火 4 水；foe 墨怪一家单列。[本, 亮]
const ELEM = {
  jin: ['#C68E2E', '#FFC23D'], tu: ['#C2622C', '#FF8C3A'], mu: ['#4FA33A', '#86E25A'],
  huo: ['#B5172F', '#FF2E4D'], shui: ['#1F5FD6', '#0FB4FF'], foe: ['#8E19A6', '#EE2EF0'],
};
const ORDER = ['jin', 'tu', 'mu', 'huo', 'shui'];
const NAMES = ['金', '土', '木', '火', '水'];

const hex2 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
// a 往 b 兑 t（0 = a，1 = b）
const mix = (a, b, t) => { const x = hex2(a), y = hex2(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
// 要透明度一律走这个
const a = (hex, alpha) => { const c = hex2(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + Math.max(0, Math.min(1, +alpha || 0)).toFixed(3) + ')'; };
// 本色 → { base 本, lit 亮, shade 影（往暗底兑 45%）, edge 边（往线兑 72%）}
const tone = (base, lit) => ({ base, lit, shade: mix(base, BASE.dark, 0.45), edge: mix(base, BASE.line, 0.72) });
const TONES = {}; Object.keys(ELEM).forEach((k) => { TONES[k] = tone(ELEM[k][0], ELEM[k][1]); });
const brass = tone(BASE.brass, ELEM.jin[1]); // 黄铜的亮面借「金 亮」
const foe = TONES.foe;

const grey = mix(BASE.dark, BASE.cream, 0.38), greyDim = mix(BASE.dark, BASE.cream, 0.22);
const panel = mix(BASE.dark, BASE.cream, 0.07), panelOn = mix(BASE.dark, BASE.cream, 0.13);
const pit = mix(BASE.dark, BASE.line, 0.60);
const inkBody = mix(foe.base, BASE.dark, 0.62), inkShade = mix(foe.base, BASE.line, 0.80);
// 段 6 第 11 步（R-173）：发试玩记录用的黑白方格图（js/logimg.js）的数据色——黑 = 1、白 = 0。这是数据，不是画面颜色：不跟着配色变，不许改（改了 tools/decode_log_image.py 解不出来）
const DATA_ON = '#000000', DATA_OFF = '#FFFFFF';

// 每章的染色（Cc 11-29 定：跟五行走，第一章金、第二章土、第三章木、第四章火、第五章水）
// 第一、二章照细设计第二节第 3 张表原样；第三章起照第二章的兑法算（暗底往本色兑 16%–46%），前两章过完再细调
function chapterTint(k) {
  const b = ELEM[k][0];
  const top = mix(BASE.dark, b, 0.16);
  return { bgTop: top, bgLow: mix(top, BASE.line, 0.72), cellA: mix(BASE.dark, b, 0.22), cellB: mix(BASE.dark, b, 0.30), grid: mix(BASE.dark, b, 0.46), tray: mix(BASE.dark, b, 0.18), glow: ELEM[k][1] };
}
const CHAPTER = [
  { bgTop: '#2C2215', bgLow: '#15100B', cellA: '#332717', cellB: '#3F3019', grid: '#5A451E', tray: '#2F2416', glow: ELEM.jin[1], elem: 0 },
  { bgTop: '#352016', bgLow: '#190F0B', cellA: '#3F2518', cellB: '#4C2B1A', grid: '#67381E', tray: '#382217', glow: ELEM.tu[1], elem: 1 },
  Object.assign(chapterTint('mu'), { elem: 2 }),
  Object.assign(chapterTint('huo'), { elem: 3 }),
  Object.assign(chapterTint('shui'), { elem: 4 }),
];
const chapter = (ch) => CHAPTER[Math.max(0, Math.min(CHAPTER.length - 1, ch | 0))];

// 旧 7 色编号 → 新 5 色（附录 A-1）：黄铜→金、朱砂→土（一直是老鼠 / 穿山甲的色）、青绿→木、青金→水、紫晶→火、赤铜→火、水银青→水。负数（-1 预放、-2 墨块、-3 泥巴格）照旧
const OLD7 = [0, 1, 2, 4, 3, 3, 4];
const fromOld = (ci) => (typeof ci === 'number' && ci >= 0 ? OLD7[ci] === undefined ? 0 : OLD7[ci] : ci);
const PAL_VER = 2; // 存盘里记 pal: 2；没有这个字段的当旧编号换

// 方块颜色编号 → 色调（负数：-1 预放的旧块画成「面板亮」、-2 墨块 / -3 泥巴格画成同一种紫黑泥格）
const elem = (i) => TONES[ORDER[i]] || TONES.jin;

module.exports = {
  BASE, ELEM, ORDER, NAMES, TONES, mix, a, tone, elem, foe, brass,
  grey, greyDim, panel, panelOn, pit, inkBody, inkShade, DATA_ON, DATA_OFF,
  CHAPTER, chapter, OLD7, fromOld, PAL_VER,
};
