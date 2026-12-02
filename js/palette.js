// 色表（新皮肤第 1 块，12-01 Cc 定色板 A，全量设计第 279 条；《风格规矩表 1.0》第一节，设计稿/风格规矩表_1.0.md）
// 全游戏的颜色只从这里取：色板 A 的 31 个色 + 规矩表里写明「算出来的」几个（不行灰、灰线、暗纹细线、章节点缀线）。
// 只有这个文件里许出现色号和 rgb 运算（tools/colorscan.js 查，check-all 的 T401）。不依赖别的文件，Node 里也能读。
// 红只有一个意思：火（一尾狐一家、火色方块）。墨怪一家 = 墨黑身体 + 玫红角 + 奶白大眼。「不行」只用灰。
// 段 4 的旧名字（BASE.dark / line / cream、panel、panelOn、pit、grey、greyDim、inkBody、inkShade、foe、brass、TONES 的 base / lit / shade / edge）
// 照规矩表第一节「从段 4 色表换过来的对照」换成新值，名字不改，老代码不用动；新名字见 A、TONES 的 face / hi、LIGHT / DARK。

// ---------- 色板 A：平时（浅底）（规矩表第一节第 1 张表）----------
const A = {
  paper: '#F7E3BC', // 纸底：每一页最底下那层；按下去、选中的面板
  cellDark: '#F2DDB6', cellLight: '#FBEACB', // 盘面里 3×3 大格交替的两种格色
  board: '#FFF3DA', // 盘面那块板的底
  panel: '#FFF5DF', // 卡片、托盘、关牌、结算板、气泡、图标按钮的底；深色底上的字；要「白」的地方
  gridLine: '#E2C99D', // 盘面小格线；没亮的能量环格；宠物格的框
  ink: '#3D2A44', // 墨线：所有描边、3×3 大格线、所有字和图标；能按能拖的东西的硬影；计数器上的小黑牌
  paperShade: '#D9BE93', // 纸影：摆着不动的东西的硬影；障碍坐的凹坑
  stone: '#C9B4A6', stoneLine: '#7C6870', // 障碍石和它的描边（全游戏唯一不用墨线描边的东西）
  brass: '#B8823A', brassLit: '#E0AE5A', // 黄铜 / 亮：宠物身上的机械件、箭头、能量环的底座；头目关里代替墨线
  inkBody: '#2E1D34', // 墨怪身体：墨怪、头目、泥巴格、墨块、脚印
  horn: '#F6097E', // 墨怪角：角和滴墨的亮点；泥巴格左上那道湿光（眼睛不用它，12-01 Cc 定，第 277 条）
  inkDrip: '#7A1E5A', // 墨滴：往下滴的墨、泥巴格上淌的泥、被抓走后留下的墨渍
  sprayPink: '#F6097E', sprayCyan: '#18CCE0', // 喷漆粉 / 青：只给反馈特效和临时主页（平时一屏里是 0）
  white: '#FFFFFF', // 白芯：方块高光条里那一小点、圆东西高光里的白点（规矩表第三节）
  deep: '#0E0810', // 深墨：只在头目关、进化转暗时用（第一节第 3 张表）
};
// 墨怪眼：眼白 = 面板色、眼珠 = 墨怪身体色（第 277 条，台账 R-209）
A.eyeWhite = A.panel; A.eyePupil = A.inkBody;
// 五行：[正面, 影, 高光]。序号就是方块颜色编号：0 金 1 土 2 木 3 火 4 水
const ELEM = {
  jin: ['#F4B53A', '#C9702E', '#FFE08A'], tu: ['#E07B3F', '#A04A3E', '#FFBE78'], mu: ['#5DB65A', '#2D7E66', '#B9E57E'],
  huo: ['#F0535E', '#AF2C5C', '#FFA889'], shui: ['#3D8FE0', '#3B4FA6', '#9AD8FF'],
};
const ORDER = ['jin', 'tu', 'mu', 'huo', 'shui'];
const NAMES = ['金', '土', '木', '火', '水'];

const hex2 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
// a 往 b 兑 t（0 = a，1 = b）
const mix = (a, b, t) => { const x = hex2(a), y = hex2(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
// 要透明度一律走这个
const a = (hex, alpha) => { const c = hex2(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + Math.max(0, Math.min(1, +alpha || 0)).toFixed(3) + ')'; };
// 算出来的（规矩表写明的兑法，不是新挑的色）
A.no = mix(A.paper, A.ink, 0.18); // 不行灰 #D6C2A6：放不下的方块、灰掉的技能块、丹不够的升级按钮
A.noLine = mix(A.paper, A.ink, 0.45); // 灰线 #A39086
A.dot = mix(A.paper, A.paperShade, 0.40); // 纸底暗纹细线 #EBD4AC（第八节第 1 条）

// 色调：{ face 正面, shade 影, hi 高光, edge 描边 = 墨线 }。段 4 的旧名字 base = 正面、lit = 高光（原来用「亮」的地方改用高光，规矩表第一节对照）
// 段 4 的「影 = 本色往暗底兑 45%」「边 = 本色往线兑 72%」两条公式作废：影用色板里那个影色，边一律墨线
const tone = (face, shade, hi, edge) => ({ face, shade, hi, edge: edge || A.ink, base: face, lit: hi });
const TONES = {}; ORDER.forEach((k) => { TONES[k] = tone(ELEM[k][0], ELEM[k][1], ELEM[k][2]); });
// 墨怪一家：身体 / 角 / 墨滴；眼睛另取 eye / pupil。base = 身体、lit = 角、shade = 墨滴
const foe = Object.assign(tone(A.inkBody, A.inkDrip, A.horn), { eye: A.eyeWhite, pupil: A.eyePupil });
TONES.foe = foe;
// 黄铜：本色 + 自己的亮面（不再借「金 亮」）。色板 A 里黄铜没有影色：shade 先借纸影（段 4 留下的计数器底边、盘框底边、壁画格的底用它兑；借金的影整块壁画会变橙），第 2、3 块换画法后不再用
const brass = tone(A.brass, A.paperShade, A.brassLit);

// 段 4 的旧名字 → 新值（规矩表第一节对照表）
const BASE = { dark: A.paper, line: A.ink, cream: A.panel, brass: A.brass };
const grey = A.no, greyDim = A.noLine; // 灰、灰暗 → 不行灰、灰线
const panel = A.panel, panelOn = A.paper; // 面板、面板亮 → 面板、纸底
const pit = A.paperShade; // 坑 → 纸影
const inkBody = A.inkBody, inkShade = A.inkDrip; // 墨块体、墨块影
// 段 6 第 11 步（R-173）：发试玩记录用的黑白方格图（js/logimg.js）的数据色——黑 = 1、白 = 0。这是数据，不是画面颜色：不跟着配色变，不许改（改了 tools/decode_log_image.py 解不出来）
const DATA_ON = '#000000', DATA_OFF = '#FFFFFF';

// ---------- 头目关、进化转暗（规矩表第一节第 3 张表）：只换底和线，五行 15 色、喷漆粉青、黄铜不换 ----------
// LIGHT / DARK 同一套键，画的时候取 roles(dark)。转暗的过渡（漫墨）是第 4 块的事，这里只给色
const LIGHT = {
  paper: A.paper, cellDark: A.cellDark, cellLight: A.cellLight, board: A.board, panel: A.panel, gridLine: A.gridLine,
  frameLine: A.ink, // 面板和盘面的描边、3×3 大格线
  line: A.ink, // 方块、宠物、墨怪的描边和硬影
  text: A.ink, // 字、图标、数字
  inkShadow: A.ink, paperShadow: A.paperShade, // 两种硬影：能按能拖浮起来的 / 摆着不动的
  stone: A.stone, stoneLine: A.stoneLine,
  monBody: A.inkBody, monHorn: A.horn, monEye: A.eyeWhite, monPupil: A.eyePupil, drip: A.inkDrip,
  no: A.no, noLine: A.noLine,
  veil: A.paper, veilAlpha: 0.6, adVeilAlpha: 0.94, // adVeilAlpha：广告页那层几乎不透（段 7，底下不画结算板）； 浮起来的卡后面盖一层：纸底色六成（第五节第 2 条）
};
const DARK = {
  paper: A.inkBody, cellDark: '#3A2742', cellLight: '#43304C', board: '#3A2742', panel: '#3A2742', gridLine: '#523B5B',
  frameLine: A.brass, line: A.deep, text: A.panel,
  inkShadow: A.deep, paperShadow: A.deep,
  stone: '#6E5866', stoneLine: A.deep,
  monBody: A.horn, monHorn: A.horn, monEye: A.eyeWhite, monPupil: A.eyePupil, drip: A.inkDrip, // 转暗时墨怪反过来：玫红身体，眼睛不变
  no: '#523B5B', noLine: '#3A2742',
  veil: A.deep, veilAlpha: 0.55, adVeilAlpha: 0.94, // adVeilAlpha：和平时同一套键（skin_paper S101）；广告页只用平时那套
};
const roles = (dark) => (dark ? DARK : LIGHT);

// ---------- 每章（规矩表第八节第 2 条，12-01 Cc 定 A：同一张纸 #F7E3BC + 章节点缀色，全量设计第 278 条）----------
// 章的顺序照旧：一金、二土、三木、四火、五水（第 244 条）。前两章先做，后四章等前两章过完（点缀线色规矩表已给，先放着）
// accentLine 暗纹三格线（纸底往这一章正面色兑 14%）；tag 盘面外框小标签、tape 关牌胶带、wheel 章页五行轮当前那一块 = 正面色；glow 冲锋关跟着鼓点闪的光 = 高光色
// bgTop / bgLow / cellA / cellB / grid / tray 是段 4 的旧键：底一律纸底，格子、格线、托盘一律色板 A 的那几个，不再跟章变
const ACCENT = ['#F7DDAA', '#F4D4AA', '#E1DDAE', '#F6CFAF', '#DDD7C1'];
function chapterOf(i) {
  const k = ORDER[i], t = TONES[k];
  return { elem: i, accentLine: ACCENT[i], tag: t.face, tape: t.face, wheel: t.face, glow: t.hi,
    bgTop: A.paper, bgLow: A.paper, cellA: A.cellLight, cellB: A.cellDark, grid: A.gridLine, tray: A.panel };
}
const CHAPTER = [0, 1, 2, 3, 4].map(chapterOf);
const chapter = (ch) => CHAPTER[Math.max(0, Math.min(CHAPTER.length - 1, ch | 0))];

// 旧 7 色编号 → 新 5 色（段 4 附录 A-1）：黄铜→金、朱砂→土、青绿→木、青金→水、紫晶→火、赤铜→火、水银青→水。负数（-1 预放、-2 墨块、-3 泥巴格）照旧
const OLD7 = [0, 1, 2, 4, 3, 3, 4];
const fromOld = (ci) => (typeof ci === 'number' && ci >= 0 ? OLD7[ci] === undefined ? 0 : OLD7[ci] : ci);
const PAL_VER = 2; // 存盘里记 pal: 2；没有这个字段的当旧编号换

// 方块颜色编号 → 色调
const elem = (i) => TONES[ORDER[i]] || TONES.jin;

// 色板 A 一共几个色（验收清单第 1 项「颜色守没守」的名单；算出来的几个另列）
const SWATCH = [...new Set([A.paper, A.cellDark, A.cellLight, A.board, A.panel, A.gridLine, A.ink, A.paperShade, A.stone, A.stoneLine, A.brass, A.brassLit,
  ...ORDER.flatMap((k) => ELEM[k]), A.inkBody, A.horn, A.inkDrip, A.sprayCyan])];
const DERIVED = [A.no, A.noLine, A.dot, ...ACCENT, A.white, A.deep, ...new Set(Object.values(DARK).filter((v) => typeof v === 'string'))];

module.exports = {
  A, BASE, ELEM, ORDER, NAMES, TONES, mix, a, tone, elem, foe, brass,
  grey, greyDim, panel, panelOn, pit, inkBody, inkShade, DATA_ON, DATA_OFF,
  LIGHT, DARK, roles, ACCENT, CHAPTER, chapter, OLD7, fromOld, PAL_VER, SWATCH, DERIVED,
};
