// 段 6 测试的公用底子（细设计第六节）：接着段 5 的 test/seg5_lib.js（静音开浏览器、三种尺寸、画面状态、点按钮），加播放器、闸门、放映室用的几样。
// 所有 Playwright 都静音启动（Cc 被测试放的音乐吵到过）。
const L5 = require('./seg5_lib.js');
// 网页里：开一段（不进闸门），返回 { len, panes }。frame 不写 = 390 宽屏上的壁画板
const MURAL = { x: 51, y: 200, w: 288, h: 340 };
// 在网页里跑一段函数（字符串），带上 G、REEL、REELS、ctx
const inPage = (page, fn, arg) => page.evaluate(([src, a]) => { const G = window.__game; return (0, eval)('(' + src + ')')(G, G.REEL, G.REELS, G.ctx2d(), a); }, [String(fn), arg === undefined ? null : arg]);
// 开一段、走到某一毫秒、画一遍，返回这一遍的画图记录（只记播放器画的、和它调用的零件）
const drawAt = (page, id, ms, o) => inPage(page, (G, REEL, REELS, ctx, a) => { const clip = REELS.byId(a.id); const r = REEL.open(clip, { params: a.params || {}, frame: a.frame, layout: a.layout, mute: true }); r.seek(a.ms); const log = []; G.D.setLog(log, { tiles: true }); try { r.draw(ctx); } finally { G.D.setLog(null); } return log.map((e) => { const o = Object.assign({}, e); delete o.t; return o; }); }, { id, ms, params: o && o.params, frame: (o && o.frame) || MURAL, layout: o && o.layout });
const CJK = /[㐀-鿿豈-﫿]/;
function stripComments(src) { let out = '', i = 0, q = null; while (i < src.length) { const ch = src[i], nx = src[i + 1]; if (q) { out += ch; if (ch === '\\') { out += nx || ''; i += 2; continue; } if (ch === q) q = null; i++; continue; } if (ch === '"' || ch === "'" || ch === '`') { q = ch; out += ch; i++; continue; } if (ch === '/' && nx === '/') { while (i < src.length && src[i] !== '\n') i++; continue; } if (ch === '/' && nx === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue; } out += ch; i++; } return out; }
// Node 里（不开画面）读播放器和分镜：规则表接上
function nodeReels() { const REEL = require('../js/reel.js'), REELS = require('../js/reels.js'), PG = require('../js/petgame.js'); REEL.init({ rules: { PG } }); return { REEL, REELS, PG }; }
module.exports = Object.assign({}, L5, { L5, MURAL, inPage, drawAt, CJK, stripComments, nodeReels });
