# 新皮肤交接本（全量设计第 279 条，台账 R-198；规格 = `设计稿/风格规矩表_1.0.md`）

五块，每块一个人做，做完往下接一节。每节写：颜色表 / 画图工具里新加了什么、怎么调、哪些是临时改的要后面收。

---

## 第 1 块：颜色表 + 线 + 阴影规矩 + 背景（2026-12-02）

对应规矩表：〇、一（第 1–3 节）、二、三（只放通用数值和画法）、八（第 1、2 节）、十一（第 1、2、3、7 项里能自动跑的）、十三。

### 1. `js/palette.js`：色板 A

- **全游戏的颜色只从这里取**。`tools/colorscan.js`（T401）照旧查：别的文件里不许出现 `#RRGGBB` / `rgb(`。
- **段 4 的旧名字一个没删**，照规矩表第一节「对照表」换成了新值，所以老代码不用动也是新颜色：

| 旧名字 | 现在是 | 备注 |
|---|---|---|
| `BASE.dark` | 纸底 #F7E3BC | |
| `BASE.line` | 墨线 #3D2A44 | |
| `BASE.cream` | 面板 #FFF5DF | 原来「奶白字」都用它，浅底上看不见，见下面「临时」 |
| `brass` | `{ base #B8823A, lit #E0AE5A, shade = 纸影 #D9BE93, edge = 墨线 }` | 色板 A 里黄铜没有影色，shade 借纸影（借金影整块壁画会变橙）。第 2、3 块换画法后别再用 shade |
| `TONES.jin/tu/mu/huo/shui` | `{ face, shade, hi, edge, base, lit }` | **base = face 正面、lit = hi 高光**（原来用「亮」的地方改用高光），shade = 色板里的影色，edge 一律墨线（两条兑色公式作废） |
| `foe`（= `TONES.foe`） | `{ base 身体 #2E1D34, lit 角 #F6097E, shade 墨滴 #7A1E5A, eye 奶白 #FFF5DF, pupil #2E1D34 }` | 眼睛不再用 lit |
| `panel` / `panelOn` | 面板 #FFF5DF / 纸底 #F7E3BC | |
| `pit` | 纸影 #D9BE93 | |
| `grey` / `greyDim` | 不行灰 #D6C2A6 / 灰线 #A39086 | 算出来的（纸底往墨线兑 18% / 45%） |
| `inkBody` / `inkShade` | 墨怪身体 #2E1D34 / 墨滴 #7A1E5A | |
| `chapter(i)` | 见下面「每章」 | bgTop / bgLow / cellA / cellB / grid / tray 旧键还在，但不再跟章变 |

- **新名字**（后面几块请用新名字，别再用旧名字写新代码）：
  - `PAL.A.*`：`paper` `cellDark` `cellLight` `board` `panel` `gridLine` `ink` `paperShade` `stone` `stoneLine` `brass` `brassLit` `inkBody` `horn` `inkDrip` `sprayPink` `sprayCyan` `white`（白芯）`deep`（深墨 #0E0810，只转暗用）`eyeWhite` `eyePupil`；算出来的 `no`（不行灰）`noLine`（灰线）`dot`（暗纹细线 #EBD4AC）。
  - `PAL.TONES.x.face / shade / hi`。
  - `PAL.LIGHT` / `PAL.DARK` / `PAL.roles(dark)`：平时和头目关、进化转暗**同一套键**（规矩表第一节第 3 张表）：`paper cellDark cellLight board panel gridLine frameLine（面板盘面描边、大格线）line（方块宠物墨怪描边和硬影）text（字图标数字）inkShadow paperShadow stone stoneLine monBody monHorn monEye monPupil drip no noLine veil veilAlpha`。画的时候 `const R = PAL.roles(isDark)` 再取，第 4 块转暗只要切这个开关。
  - `PAL.ACCENT[i]`：每章点缀线色（五章都给了，前两章在用）。
  - `PAL.SWATCH`（色板 A 的 31 个色）、`PAL.DERIVED`（规矩表写明算出来的那几个）：验收清单第 1 项「色板以外」就照这两张表数。
- **每章**（第八节第 2 条，Cc 定 A）：`PAL.chapter(i)` → `{ elem, accentLine（暗纹三格线）, tag（盘框小标签）, tape（关牌胶带）, wheel（五行轮那一瓣）= 正面色, glow（冲锋关的光）= 高光色 }`。第一章金：#F7DDAA / #F4B53A / #FFE08A；第二章土：#F4D4AA / #E07B3F / #FFBE78。第三到五章值已经在表里，但「后四章等前两章过完」，没有人验过。

### 2. `js/draw.js`：线、硬影、高光的通用画法（新加，在「黄铜刻度环」前面那一节）

| 名字 | 是什么 | 怎么调 |
|---|---|---|
| `D.LW` | 第二节线宽表：`art 3 / artIn 1.5`、`card 2 / cardIn 1`、`unit 1.5 / unitIn 1`、`face 1`、`block 2`、`blockMini 1.5`、`stone 1.5`、`board 3.5`、`boardBox 2.5`、`boardCell 1`、`panel 2.5`、`float 3.5`、`mainBtn 3`、`icon 2`、`fx 2`、`tape 1.5`、`dot 1`、`title 5` | `ctx.lineWidth = D.LW.panel`。**线宽不乘屏幕倍数** |
| `D.LW_SET` | 只许出现的几档 `[1, 1.5, 2, 2.5, 3, 3.5, 5]` | 验收清单第 7 项用 |
| `D.OFF` / `D.shadow(kind, dark)` | 第三节第 2 条硬影：`blockMini 2`、`block 3`、`drag 7`、`iconBtn 3`、`smallBtn 4`、`mainBtn 6`、`panel 4`、`board 5`、`float 8`、`homeMon 10`。返回 `{ off, col }`，能按能拖浮起来的是墨线色，摆着不动的是纸影色；`dark` 时两种都是深墨 | `const s = D.shadow('mainBtn')` |
| `D.unitOff(w)` | 局内宠物、墨怪、障碍、丹的影子 = 自己宽度的 8% | 颜色用 `PAL.roles(dark).paperShadow` |
| `D.slab(ctx, x, y, w, h, r, o)` | 一块板子：硬影 + 平涂 + 一圈线。`o = { kind（照 OFF 表取影子）, face, line, lw, off, shadow, dark }`，默认面板色、描边 2.5、frameLine | 面板、托盘、卡片、按钮的底子。会记一条 `slab`（带 lw、off）进画图记录 |
| `D.layers(ctx, x, y, w, h, tn, o)` | 方的东西的四层：正面平涂、影带（贴底、缩 8%、高 32%）、高光竖条（左 14% 上 12%，20%×40%）+ 白芯（8%×18%）、墨线，加硬影。`o = { lw, off, shadow, r（默认边长 18%）, hiShape(c, x, y, w, h)（换高光形状：第 2 块的五种小图案从这里塞，框是 34%×40%）, noHi, noBand, line, dark }` | 第 2 块方块：`D.layers(c, 0, 0, s, s, PAL.elem(e), { lw: D.LW.block, off: D.OFF.block, hiShape })` |
| `D.roundHi(ctx, cx, cy, r, col, white)` | 圆东西的高光：左上圆点（往左 30%、往上 32% 半径，半径 28%）+ 白点 | 丹、墨怪、宠物的头 |
| `D.barHi(ctx, x, y, w, h, col)` | 主按钮的横高光（离左右 12、离上 8、高 14、圆角 7） | 第 3 块主按钮 |
| `D.hiPulse(tn, k)` | 「可以点」= 高光条在高光色和面板色之间一明一暗（段 4 / 段 5 表第 17 行新画法），k 用 main.js 的 `breathe()` | 第 3 块：`D.barHi(ctx, x, y, w, h, D.hiPulse(PAL.TONES.jin, breathe()))` |
| `D.tape(ctx, cx, cy, w, h, ang, col)` | 胶带（圆角 4、墨线 1.5） | 关牌那条已经用上；赢的结算板的粉青两条给第 3 块 |
| `D.paper(ctx, w, h, accent, dark)` | 纸底 + 九宫暗纹（小格 13、三格线 39、细线 #EBD4AC、三格线 = 章节点缀线），**画一次存成离屏图，之后只贴**；`D.paperBuilt()` 是一共重画过几次（测试查）。`dark` 时只铺头目底、不画暗纹（第 4 块要不要暗纹自己定） | main.js 的 `drawBg()` 现在就是 `D.paper(ctx, W, H, CH.accentLine)` |

### 3. 这一块已经改到画面上的

- 纸底 + 九宫暗纹替换了原来的上下渐变和两个淡齿轮（规矩表：背景不许渐变）。
- 盘面外框上沿左端的章节小标签 `chapterTag()`（main.js，28×14 × 屏幕倍数，正面色，墨线 2；画图记录 `chapTag`）。**偏离样张一处**：样张是下沿压进框 2，游戏里顶栏离框只有 6、左上是丹槽，再往上会碰丹槽，所以压进框里四成。
- 关牌上沿中间一条章节色胶带（画图记录 `tape`；`seg5_card` 的 T518「关牌只有三样」把 `tape` 算作装饰放行）。
- 冲锋关跟着鼓点闪的光：`chapter().glow` 现在是高光色（段 4 表第 14 行），代码没动，取色变了。
- 章页五行轮：亮的瓣用正面色、没亮的用格线色；正在看的那一章那一瓣也用正面色（`REEL.wheel` 多一个参数 `cur`）。打完的章照段 6 第 11 步照旧亮。
- 段 4 表第 8 行：墨怪眼睛 = 奶白大眼 + 黑眼珠（pets_art.js `drawMon`）；身体、角、墨滴走色表。
- 段 4 表第 13 行：正好填满的夸奖描圈 = 喷漆青、宽 4（画图记录 `praiseRing`）。小星照旧用这块的色调（现在 lit = 高光色）。
- 预放的旧块（颜色编号 -1）= 障碍石色 + 石线（样张第 14 关那几排就是它）。只换了色，正式画法（没有影带、横白条、纸影）是第 2 块的事。

### 4. 临时改的，后面几块要收（全在代码里写了「新皮肤第 1 块（临时）」）

| 哪里 | 临时怎么改的 | 为什么 | 谁收 |
|---|---|---|---|
| main.js `COL.text` | 奶白 → 墨线 | 浅纸底上奶白字、奶白图标看不见（规矩表第六节字色：纸底、面板上用墨线） | 第 3 块（按钮、面板上的字和图标定好后看哪些该回面板色，比如墨色小牌、金按钮上） |
| main.js `COL.dim` | 不行灰 → 灰线 | 版本号、编号这些淡字在纸底上看不见。规矩表说版本号用墨线色 | 第 3 块（主页是第九节，归谁做谁收） |
| main.js `TH.faint` | 不行灰 → 灰线 | 章页没到的关号、锁着的树林格的锁看不见 | 第 3 块 |
| main.js `tapGlow()`（7 处一明一暗的亮边） | 黄铜亮 → 黄铜本色 | 黄铜亮在纸底上几乎看不见；新画法「按钮上那道高光一明一暗」要等按钮有了高光条（`D.hiPulse` 已备好） | 第 3 块：换成 `D.hiPulse`，删 `tapGlow` |
| main.js 章页五行轮「正在看的那一章」那道细弧 | 奶白 → 墨线 | 奶白看不见 | 第 3 块 |
| main.js 宠物园草地 | 木影→水影渐变 → `D.slab(…, { kind: 'panel' })` 一块面板，草丛用木的正面色 | 边的公式作废后渐变两头都成了墨线色，整块墨黑、占半屏，纸色不到六成 | 第 3 块（宠物园面板正式画法） |
| main.js 技能块飞回、宠物叼着块的虚线框；pets_art.js `carryGhost` | 奶白虚线 → 墨线虚线 | 浅盘面上看不见 | 第 2 块（方块、拖动）|
| main.js 截屏页右上角的张数（snapCount） | 奶白字 → 墨线 | 看不见 | 试玩工具，第 3 块顺手 |
| palette.js `brass.shade` | 借纸影 | 色板 A 没有黄铜影色 | 第 2、3 块换掉计数器、盘框、砖块、壁画格的旧画法后不再用 |

### 5. 这一块没做、留给后面的（照分工）

- 方块、障碍石、泥巴格的四层画法和五种小图案（第 2 块）；盘面板底 #FFF3DA、盘框 3.5 墨线、大格线 2.5 墨线（现在还是黄铜框、黄铜大格线）。
- 按钮、面板、卡片、计数器换皮（第 3 块）：现在还是段 4 的黄铜计数器、无硬影的面板；关牌后面盖的还是墨线 78% 暗层（规矩表要纸底六成，`PAL.roles().veil / veilAlpha` 已备好）。
- 头目关、进化转暗和漫墨过渡（第 4 块）：`PAL.DARK`、`D.paper(…, dark)`、`D.shadow(kind, true)` 已备好。出场、进化的整屏段现在还是段 6 的深色底。
- 临时主页（第九节）：现在还是原来那张插画底。
- 墨怪的身体现在是外圈墨滴色 + 里面墨怪身体色（段 4 的「影 + 本」两层画法换了色），正式画法归画墨怪的那一块。

### 6. 检查

- 新测试 `test/skin_paper.js`（接进 check-all）：S101 色板 31 色、旧名字对照、墨怪一家、转暗那一套；S102 每章；S103 线宽、硬影；S104 纸底只画一次、每帧最先贴；S105 第 1 关局内三种尺寸纸色 ≥ 60%、平时喷漆青 = 0、色板以外 ≤ 2%（现在约 0.5–0.7%）；S106 盘框小标签、关牌胶带、章页翻章换点缀色。
- 改了的老检查：`seg5_map` T537「翻章底色换成那一章的」→「底上的点缀色换成那一章的」（`G.chTint` 现在返回点缀线色，第 278 条）；`seg5_card` T518 放行 `tape`。
- 后面几块：换了方块 / 按钮以后，S105 的「色板以外 ≤ 2%」和「纸色 ≥ 60%」照样要过；可以往 skin_paper 里接验收清单第 7 项（画图记录里 `slab` 的 lw 只出现 `D.LW_SET`）、第 8 项。
