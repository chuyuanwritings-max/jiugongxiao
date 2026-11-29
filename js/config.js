// 可调的数都在这里。机器人量出来的结果见 README。
module.exports = {
  // 一局几秒：第一张画送分，后面 3 分钟
  timeFirst: 270,
  timeNormal: 180,
  // 拼完整幅画剩下的每秒换多少分
  timeBonusPerSec: 10,

  // 计分
  scoreUnit: 18, // 消一行 / 一列 / 一宫
  centerMul: 5, // 中宫按洛书「五居中」×5
  streakStep: 0.25, // 连着几步都消，每多一步倍率 +0.25
  streakMax: 3,

  // 出块难度：d = 画的序号 × perLevel + 这局过了几成 × perTime（0..1）
  diffPerLevel: 0.22,
  diffPerTime: 0.45,
  diffMax: 1,
  diffFirstScale: 0.4, // 第一张画：难度打四折，送分
  // 三类块的权重：小 / 中 / 大，随 d 变
  weightSmall: (d) => 1.4 - d * 0.9,
  weightMid: () => 1,
  weightBig: (d) => 0.15 + d * 0.9,
  // 发三块时最多重抽几次来保证「有一种摆法三块都放得下」
  dealTries: 40,

  // 假广告：每局最多几次，占位倒计时几秒
  adMax: 3,
  adSec: 3,
  reviveTime: 20,


  // 机关收藏
  sparrowSec: 5, // 铜雀：消中宫 +5 秒
  crossbowStreak: 3, // 连弩车：连击到 3 射穿最满的一行

  // 正式插画（Midjourney）：放进 images/ 后把文件名写在这里，按画的顺序（机关城 / 墨非·沙盘 / 城头日出）。
  // 空着或某张读不到，就用 art.js 里代码画的那张。只读列在这里的，免得找不到文件时控制台报错
  paintImages: [],
  // 0.8.1 Midjourney 第 1 批（画风 BDL-02-a 无主之地2 简化版，需求单 生图/需求_主视觉与宠物头像_20261124.md）：
  // 图放进 images/ 后把文件名写在这里就自动换上；空着或读不到，就用代码画的（圆章一个字、九宫格徽记）
  homeArt: 'home.jpg', // 主菜单主视觉，9:16（第 1 批 Cc 选第 1 张）
  petArt: { tongque: 'pet_tongque.png', jinchique: 'pet_jinchique.png', baozhu: 'pet_baozhu.png', modou: 'pet_modou.png', sanweihu: 'pet_qilin.png' }, // 抠好底、256×256

  // 段 4：块的颜色、页面的颜色（blockColors、prefillColor、gemColors、color、theme）整块拿掉了，全游戏的颜色只从 js/palette.js 的色表取
};
