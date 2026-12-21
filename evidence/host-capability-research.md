# BiliMusic 完整复刻 Komi Store · Manga：宿主能力调研

> 日期：2026-12-21  
> 调研对象：BiliMusic 0.6.3（`BiliMusic 0.6.3 源码`）插件契约与主题实现；参考软件：Komi Store 的 Manga Personality 分支。  
> 已有落地：主题包 0.2.4（纸墨/单色墨/北境）、图标主题 0.1.0（152 槽）、播放页布局 0.1.2、白色启动器图标 APK（navo98）。  
> 关联文档：[Komi 能力证据清单](komi-manga-inventory.md)、[宿主能力审计（G1–G20 原始证据）](host-capability-audit.md)。

## 0. 结论摘要

**用现有契约可以做到“高识别度近似”，但做不到 100% 复刻 Komi Manga。** 原因不是调色不准，而是 Komi 的 Manga 是一套**全应用双分支皮肤**：它替换了组件的形状、描边、硬阴影、按压物理、程序化装饰、多轴配色、多脚本字体与动效；而 BiliMusic 目前是“**13 个颜色 token + 38 个材质挂点 + 10 个播放页布局位 + 152 槽矢量图标**”的局部换肤系统。

宿主样式扫描（0.6.3，粗略统计）显示：83 个 CSS 文件里 `border-radius` 有 889 处、89 种取值，其中 **820 处是非零硬编码**，只有 13 处走 `var(--radius-control)`；`font-size` 有 1259 处、216 种取值；`box-shadow` 220 处、161 种；`transition` 159 处；主题只控制 13 个颜色变量，`--coral`（131 处）、`--blue`、`--on-accent` 等仍是固定值。仅靠声明主题 JSON，无法改变封面圆角、主按钮、分段控件选中胶囊、设置图标底座、插件市场整页与弹层等外观。

宿主审计把必须改宿主的能力缺口归纳为 **G1–G20**（逐条索引见 §4.1，原始证据见 [host-capability-audit.md](host-capability-audit.md)）；其中 host-audit 建议的 P0 集合是 **G1、G2、G4、G5、G8、G11、G12**。

### 要 100% 复刻，宿主必须新增的 6 类能力（P0）

1. **全域组件样式可主题化**：把圆角、描边、阴影、字体梯度、状态色等从硬编码提升为令牌，并让所有组件（含门户弹层、插件市场、设置页、图片/封面/头像占位）都消费令牌；或者开放**受控的主题作用域 CSS**，以稳定部件属性（`data-theme-part`）覆盖剩余硬编码。
2. **纸色 × 强调色独立轴与强明暗**：支持 3 纸色 × 5 强调色自由组合、各轴独立持久化、可强制 light/dark 而不跟随系统；保留原始品牌色（不自动改色）并单独处理文字可读色。
3. **多模式、分层、可平铺的背景与程序化装饰**：按 Mode/Paper 提供不同网格/网点/速度线图层，支持平铺、混合模式、透明叠加、显式底色与阴影；取消固定 0.82 蒙层，修正 backdrop 用加权平均色的问题。
4. **完整字体排版系统**：14 个语义字阶、按脚本回退的 8 套 display + body 变体 + mono、大写标题、字距/行高、数字 tnum、禁合成粗体；配套放宽资源上限或由宿主内置字体。
5. **状态化交互物理**：InkPress 按压位移 + 阴影收缩、hover 抬升、无 ripple、3dp 焦点环、三档动效/spring 时长。
6. **外壳、弹层与系统栏**：顶/底栏/Scaffold/侧栏/对话框/下拉/Toast 的 Manga 形态，状态栏/导航栏/桌面标题栏/启动页，以及支持变体轴、分组、实时预览的主题选择器。

### 推荐路线

- **路线 A：全域令牌化**（安全、跨端、干净，但工作量大，且单独做仍难表达程序化装饰与状态物理）。
- **路线 B：作用域主题 CSS + 稳定部件协议**（最快逼近 100%，能覆盖当前硬编码圆角/颜色/纹理/按压；要求宿主做作用域隔离、白名单与稳定 DOM 锚点）。
- **推荐 A + B 组合**：以 A 作为长期基座，P0 阶段先用 B 补齐剩余硬编码与程序化装饰；C（声明式装饰 API）可作为无 CSS 的轻量主题备选。详见 §6。

**粗估工作量（1 名熟悉前端的工程师，仅视觉主题系统，不含业务重构）**：

| 方案 | 达到约 90% 视觉复刻 | 达到 100% 基线 | 主要代价 |
| --- | --- | --- | --- |
| 仅 A 全域令牌化 | 35–60 人日 | 50–80 人日 | 要改 83 个 CSS 与大量组件；程序化装饰仍需额外 API |
| **A + B（推荐）** | **25–40 人日** | **40–65 人日** | 需设计稳定部件协议与 CSS 安全边界；跨端一致需测试 |
| 仅 B 作用域 CSS | 15–25 人日 | 25–40 人日 | 强依赖 DOM 稳定性，系统栏/布局结构仍做不了；维护成本高 |

以上为基于 0.6.3 代码量的量级估计，宿主团队应按实际架构评审。

## 1. 调研范围与方法

- 阅读 Komi Manga 的完整视觉实现并整理为 9 大能力域、约 60 项可勾选清单：[`komi-manga-inventory.md`](komi-manga-inventory.md)。
- 审计 BiliMusic 0.6.3 插件 SDK、主题渲染器、材质渲染器、视觉布局、插件市场与全局 CSS，并在真机（Android 真机（Android 17，1260×2800））用 WebView 调试与截图逐项验证。证据文件：[`host-capability-audit.md`](host-capability-audit.md)。
- 复核已交付主题 0.2.4、图标主题 0.1.0、播放页 0.1.2 的实现边界，区分“当前契约下能做到的”与“必须宿主改代码的”。
- 局限：部分宿主能力依赖静态扫描与代表性界面验证，宿主内部结构可能随版本变化；“完全复刻”的最后一公里还包括尚未枚举的页面空态、平台差异与字体授权，需要逐页验收。

## 2. Komi Store · Manga 到底是什么

Komi 并非“圆角为 0 的 Material 主题”。它在 Compose 里通过 `if (isManga)` 为 20 多个组件各自写了一套 Manga 分支，并叠加程序化绘制。关键参数：

| 域 | Komi Manga 做法 | 对宿主的含义 |
| --- | --- | --- |
| 纸色 | Day/Night/Nord 三套各 20+ token；纸张色独立持久化，**不随系统深浅切换** | 需要与 light/dark 解耦的 paper 轴，以及强明暗 |
| 强调色 | 5 套：CRIMSON `#D8202A`、COBALT `#1F4ED8`、SUN `#F5A300`、FROST `#88C0D0`、MONO 反色；各带 `onPrimary` | 需要独立 accent 轴与精确色值/配对前景色 |
| 形状/描边 | 全直角 `corner=0`；面板 3dp、按钮 2.5dp、chip 2dp；顶线 4dp | 需要全局圆角/描边宽度令牌，含 2.5/3dp 非整数档 |
| 阴影/按压 | 零模糊硬阴影：卡片 6dp、按钮 4dp、弹层 14dp；按压面位移+阴影收缩（pressInset 1/2、hoverLift 2/3）；`indication=null` 去 ripple，用 3dp 焦点环 | 需要“状态物理”能力（位移、阴影缩放、去水波纹、焦点环） |
| 程序化装饰 | 整屏网格 cell 26dp/线 1dp/α .05–.06；点阵 r 1.1/间距 5；角部网点 120×90dp、径向渐隐 maskR=对角×.7、boost 1.6；halftone Multiply；速度线 120 辐条与 56 辐条 wash；12 齿星芒；Stamp 斜切 30%/21%；徽章旋转 −8°/−6°/−4°/+2° | 需要可分层、可平铺、可混合的纹理/装饰 API（或受控 CSS），单张背景图远远不够 |
| 字体 | 8 套 display 按脚本回退 + Noto Sans 6 变体 + JetBrains Mono；14 个 role（display 32/36、screenTitle 24/28、sectionTitle 20/24、cardTitle 16/24、itemTitle 16/24、body 14/20、reading 16/24、caption 12/16 tnum、mono 12/16、labelLarge 16/24、label 14/20、labelSmall 12/16、overline 11/16、stamp 14/16、numeral 24/28）；标题自动大写；禁合成粗体 | 需要语义字阶、字体回退链、大写转换、OpenType 特性与字体资源上限/内置字体包 |
| 动效 | MotionLevel FULL/SUBTLE/OFF + 6 组 spring + 150/300/500ms 等时长；按压/悬停/入场/列表-详情/数字滚动等 | 需要动效档位与按角色的缓动/弹簧令牌 |
| 组件 | Button（5 variant×3 size）、IconButton、FAB、Segmented、Chip、Badge、List（容器 3dp 边+硬阴影、行分割 2dp、5dp 选中竖条）、TextField、Checkbox/Radio/Switch、Sheet、Dialog、Dropdown、Toast、TopBar、BottomBar、Scaffold 等均有专属形态 | 只调几个颜色不够；需要每个组件都有可主题化路径或受控 CSS |
| 外壳 | Scaffold 默认整屏网格，可开整屏点阵；顶栏 speedLineWash + 3dp 分割线；底栏 66dp、选中图标胶囊 48×30dp；桌面侧栏 62dp rail | 需要页面骨架级装饰位；移动端还要 edge-to-edge 与系统栏明暗 |
| 图片/占位 | 无 Manga 位图；矢量图标 + Monogram 占位（display 大写）；图片 ColorMatrix 印墨滤镜；头像/图标叠加网点 α .06 + 2.5dp 方框 | 需要占位组件、滤镜/叠加层与封面框能力 |

最容易被低估的 5 点（摘自证据清单 §10）：

1. **InkPress 贴纸物理**：按压时修饰面位移、阴影收缩为 0，桌面 hover 反向抬升；所有可点组件依赖它，且与 `indication=null` 一起替代 ripple。
2. **点阵/网点的精确平铺与层序**：ImageShader 平铺、遮罩渐隐、Multiply、调用点不同的 boost，难以用通用背景图表达。
3. **全应用同步双分支**：从按钮到 Toast 都要同时切到 Manga，漏一个组件就露出 Classic 圆角。
4. **多脚本字体 + 禁合成粗体**：按语言 tag 动态选 8 套 display 与 6 套 body，Anton/Mono 禁止假粗体。
5. **手作不规则几何**：倾斜 chip、旋转 badge、贴纸越出面板、弹窗带旋转入场；许多依赖 hover/focus/pressed/selected/dark/enabled 的运行时状态。

## 3. BiliMusic 现有主题机制（0.6.3）

### 3.1 已有能力

- **主题文档**（≤16 KiB）：`light` / `dark` 各 13 个 token（background、surface、surfaceRaised、textPrimary、textMuted、border、accent、accentForeground、selection、focus、danger、warning、success）；`fonts`（ui/lyrics/mono，woff2 ≤512 KiB）；`icons`（play/pause/previous/next/queue，PNG ≤64 KiB）；`backgrounds`（app/player/lyrics，PNG ≤768 KiB）；`material`（角色半径/描边/阴影/状态、chrome/panel/overlay 参数）；`recipes`、`bindings`、`values`。
- **主题变体**：`contributes.themes` 最多 25 项，每项只能声明 `id`/`title`/`entry`；主题同时写 `light` 与 `dark`。
- **材质角色**：`surface`、`surface.featured/card/group/tile`、`chrome`、`chrome.header/sidebar/playback/navigation`、`overlay`、`row`、`control`，以及 hovered/pressed/selected/disabled 状态；字体、纸色、网格、内阴影都可用现有角色表达（0.2.4 已这么做）。
- **图标主题**：`contributes.iconThemes`，`vector-v1` 文档 152 槽（143 系统 + 8 文件夹模式 + 1 主题系统），最多 25 项；本项目 0.1.0 已覆盖全部槽位并含 filled 激活态。
- **播放页 M12**：10 个播放相关 surface 可套布局/预设；部件（part）受控选择器 + 属性白名单；本项目的播放页 0.1.2 已能实现直角、2px 墨线、硬阴影、排版与文字风格。
- **widgets/effects**：另可声明 14 个视觉 surface（含 queue、navigation、overlay、plugin-page），但它们是独立插件贡献，不是主题自动套用机制的一部分，且不覆盖首页、音乐库、搜索、我的、设置、插件市场。
- **独立页/标准页外观**（`extensionAppearance`）：只向页面注入 27 个键（13 色 + `--font-body/control` + `--text-scale` + 间距 + `--radius-control/panel` + `--control-height` + 2 个 motion 值），不含 material 角色、背景图、图标/字体资源、阴影、缓动；高对比/强制色/大屏/减透明/Android 还会触发 profile 降级（`src/features/plugins/theme.ts:203-235`、`appearanceRuntime.ts`）。
- **资源/复用限制**：纯主题自动套用要求 `entry:null` 且 `contributes` 只有 `themes`；因此纯主题不能携带设置项、选项面板或额外脚本。

### 3.2 关键实现位置

| 文件 | 作用 |
| --- | --- |
| `src/features/plugins/theme.ts` | 主题加载、13 token → CSS 变量、字体注册、backgrounds、theme-color meta、data-extension-theme / data-theme-paint |
| `packages/plugin-sdk/material-render.mjs` | `themePalette`、`legible`、`safeAlpha`、材质角色解析与 CSS 输出 |
| `packages/plugin-sdk/materials.mjs`、`src/styles/material-roles.css` | 材质角色契约与挂点样式（`data-material-role`） |
| `src/features/visual/layoutPartRules.ts` | M12 part 白名单、属性白名单与编译 |
| `src/shared/icons.tsx` | 图标主题渲染与 Lucide 回退 |
| `src/styles/*.css`（83 个文件） | 大量未令牌化样式（见 §4 与 §5.5） |
| `src/features/plugins/*`、`src/ui/*` | 主题/插件详情、插件市场、设置页、ActionMenu 等 |

### 3.3 已有但未文档化的挂点（改造成本低）

- **DOM 锚点**：`data-visual-role` / `data-visual-key` 已打在 `src/app/App.tsx:1597,1695,1724`、`src/shared/Artwork.tsx:57`、`src/features/collections/*`、`src/features/library/LibraryEntry.tsx:52,79`、`VideoResultRow.tsx:56,69`；effects/widgets 已在用，扩展到非播放表面即可作为通用装饰挂点（配合 G12/G14）。
- **CSS 变量**：`--playlist-toolbar-radius/shadow`（`material-roles.css:246`）、`--tt-blur`（`visual-composition.css:8,807`）、`--ui-button-surface/border/ink`（`global.css:129-152`）、`--large-target`/`--plugin-target`、`--plugin-accent-dark`（`global.css:107`）、`--playing-row-surface`/`--playing-mark-surface`、`--on-accent`、`--brand-accent`、`--extension-accent-*`。其中部分尚未纳入主题契约，可直接暴露为 token（G4/G20）。
- **属性开关模式**：`extension-theme.css` 已用 `:root[data-extension-theme-backgrounds~='player']` 等属性选择器，新增角色/状态可沿用 `data-theme-*` 标记。
- **宿主代绘入口**：`material.background.source:'nowPlaying'` 让宿主读取封面绘制背景（插件拿不到封面地址），是唯一“宿主代绘”资源入口；同类机制可扩展到用户壁纸/动态封面（只传能力标记，不传数据）。
- **原生注入小改点**：`src-tauri/src/plugin_runtime/page.js:87-100` 的颜色注入与 `page.rs:317-330` 的背景色解析，扩展注入键列表即可让独立页获得更多外观变量（G15/G16）。

## 4. 差距总览

| 能力域 | Komi 要求 | BiliMusic 0.6.3 现状 | 对应缺口 | 差距性质 | 优先级 |
| --- | --- | --- | --- | --- | --- |
| 主题模型/调色 | 3 纸色 × 5 强调色、精确品牌色、强明暗、派生色 | 13 token + light/dark；`legible` 自动改色；无轴/无强明暗；纯主题无设置 | G2、G10、G19 | **协议/数据模型** | P0 |
| 背景与纹理 | 每模式网格/点阵/角网点/混合/速度线 | 3 槽 PNG、单层、center/cover、固定 0.82 蒙层、backdrop 取均值 | G1、G2、G3 | **能力缺失** | P0 |
| 字体排版 | 14 字阶、多脚本 8+6+1 套、大写、tnum、禁合成粗体 | 3 槽字体（ui/lyrics/mono）、无字阶、资源受 2 MiB/512 KiB 限制 | G8、G9 | **能力+资源限制** | P0 |
| 形状/阴影/按压 | 全直角、2/2.5/3/4px 描边、零模糊硬阴影、按压位移、无 ripple、3dp 焦点环 | 材质 radius 可设 0，但 820 处硬编码圆角；shadow 非 inset α≤.45、重复角色忽略 shadow；无按压位移、无去 ripple；封面/头像/主按钮/分段胶囊/弹层仍圆 | G4、G5、G6 | **覆盖+能力缺失** | P0 |
| 组件/弹层 | 20+ 组件 Manga 分支，含市场/设置/弹窗/Toast | 38 个材质挂点；插件市场整页、设置行、封面、头像、分段控件、ActionMenu、下拉菜单均未主题化 | G4、G11、G20 | **覆盖缺失** | P0 |
| 程序化装饰 | 点阵/网点/速度线/星芒/印章/倾斜溢出 | 主题不能注入 CSS/JS/DOM；M12 仅播放页 10 个 surface、禁 `url()`/`repeating-gradient`/`text-transform`/`transition` | G1、G13、G14（+ 路线 B） | **能力缺失** | P0 |
| 动效 | 三档 Motion + spring + 入场/按压/转场 | 全局 transition 159 处但未令牌化；主题只影响颜色；M12 无 transition/animation | G7 | **能力缺失** | P1 |
| 外壳/系统 | Scaffold 网格、顶底栏装饰、侧栏 rail、edge-to-edge、系统栏明暗 | 布局仅播放页；主页面无布局/装饰槽；系统栏仅随 color-scheme；无桌面标题栏 token | G12、G16、G17 | **结构+系统能力** | P1（样式）/P2（结构） |
| 图标/图片/占位 | 矢量图标、Monogram 占位、网点/滤镜、封面框 | 图标主题完整；图片占位/封面/头像/滤镜不可主题化 | G18 | **覆盖缺失** | P1 |
| 选择/预览/工具 | 分组、轴、实时预览、立即套用、按轴持久化 | 扁平下拉、无轴/分组/预览；选中态与菜单仍是宿主默认蓝灰配色；需重新构建打包 | G19、G15 | **UX+开发工具** | P1 |

### 4.1 宿主审计缺口索引（G1–G20）

> 编号沿用 [host-capability-audit.md](host-capability-audit.md) §3 的 G1–G20；优先级为 host-audit 建议，本报告 §7 的排期在此基础上按交付路径合并。

| 编号 | 缺口与最小 API 方向 | 优先级 | 详见 |
| --- | --- | --- | --- |
| G1 | 程序化纸纹/网点/速度线/星芒无入口；新增 `backgrounds.pattern`/`decorations`（只允许包内 PNG + 受限渐变） | P0（纸纹）/P1（速度线、星芒） | §5.2、§5.6 |
| G2 | 固定 0.82 shade 使纸纹仅约 18% 可见；`safeAlpha` 为 7:1 抬高 shade 并把最坏黑白加入 surfaces、污染 accent；需 `veil`/`patternOpacity`/decorative 层不入色板、shade 0–1 不再强制 7:1 | P0 | §5.1、§5.2 |
| G3 | 背景仅 3 槽、light/dark 共用、无 per-surface；扩为 per-mode × per-surface，支持 `repeat/position` | P1 | §5.2 |
| G4 | 主按钮/搜索框/分段/封面/头像/菜单/队列抽屉/插件市场硬编码 radius/背景/模糊；材质 `control` 不含 `.ui-btn*`，需组件改读 `--bm-*` 并去固定 `blur(22px)/blur(52px)` | P0 | §5.4、§5.5 |
| G5 | 材质上限过紧：stroke/divider ≤4、按角色放宽 shadow alpha（含 row/control ≤1）、radius 0–64、chrome 可 `'host' \| number`、shadow offset ±32 | P0 | §5.4 |
| G6 | 状态仅 fill/opacity，无法按压平移/悬停抬升/硬阴影收拢；`materialStates` 增 `transform/shadow/blur` 或 `motion.press` | P1 | §5.4、§5.7 |
| G7 | 无动效 token、插件无法控时长/缓动/按压；新增 `motion` 并纳入 `extensionAppearance` 与 WebView 注入，reduced-motion 强制 0 | P1 | §5.7 |
| G8 | 字体仅 3 槽/512KiB、无字重/脚本/display；新增 `fonts.display/heading`，每槽可多 WOFF2 分片 `{src,weight,style,unicodeRange}` | P0（display）/P1（多字重） | §5.3 |
| G9 | 缺语义字阶/大写/字距/行高/字重；新增 `typography` 对象（heading/body/label/button）映射 `--type-*` | P1 | §5.3 |
| G10 | 13 色不足：增 `accentHover/accentSoft/surfaceAlt/surfaceSunken/onSurface/overlayScrim` 并暴露衍生变量 | P1 | §5.1 |
| G11 | portal 弹层主题失效：`--surface/--text` 未定义、缺 `data-material-role`/被 trusted 重置；统一 portal 作用域、补别名、收窄 trusted | P0 | §5.5 |
| G12 | M12 仅 10 个播放表面，不能改主壳/列表/设置/市场；扩 `VISUAL` 基底或新增全局 `slots`（header/sidebar/row/card） | P0（全局布局）/P1（局部 slot） | §5.6、§5.8 |
| G13 | presentation 缺 animation/transition/text-transform/background-image/backdrop-filter/translate，url 限制过严，根阴影被裁切；按白名单增补 | P1 | §5.6 |
| G14 | 装饰层/速度线/粒子/星芒无通用挂点，effects 只随播放表面；`decorations` 或 effects 支持 background/surface 任意页 | P1（装饰）/P2（粒子） | §5.2、§5.6 |
| G15 | 标准页/插件页拿不到完整外观（WebView 仅 13 色）；`appearance.variables` 扩 material/背景/图标/字体/motion/typography，允许受限 appearance/variant | P1 | §5.8 |
| G16 | 独立页/窗口 chrome 不可定制；`views.chrome`（hiddenTitle/titleStyle/background/safeArea） | P1（自定义顶栏）/P2 | §5.8 |
| G17 | 系统外壳/状态栏/导航栏/原生标题栏不受主题影响；新增 `systemChrome` 或由宿主从主题派生原生层 | P2 | §5.8 |
| G18 | 图标 PNG 仅 5 槽、无状态/上下文变体、无插画/占位；扩 PNG 槽/vector 变体/illustrations | P2 | §5.9 |
| G19 | 主题全局单一、无预览/参数化；`themes[].params`、预览缩略图、`themeOverrides`，选择器仍不让主题作用于安装/授权确认 | P2 | §5.10 |
| G20 | 主题不暴露 accent 衍生变量与 shadow/radius 细节；补全 `--extension-theme-*` 并给 `--surface/--text` 别名 | P1 | §5.1、§5.5 |

> host-audit 的 P0 集合（G1/G2/G4/G5/G8/G11/G12）与本报告“6 类 P0 能力”对应：G1/G2 对应背景与装饰，G4/G11/G20 对应组件与弹层，G5/G6 对应形状与按压，G8/G9 对应字体，G12 对应外壳/布局；主题模型轴与选择器（§5.1/§5.10）是本报告额外强调的复刻前提。

下面的逐域小节把“现状→为什么不行→需要什么 API→验收口径”写清楚。

## 5. 逐域分析

### 5.1 主题模型与调色：从“两份 13 token”到“多维精确色板”（G2、G10、G19）

**现状**

- 主题只提供 `light`/`dark` 两份 13 token；`accent`/`accentForeground` 成对出现。
- `themePalette` 会用 `legible` 与 `safeAlpha` 自动调整颜色以满足对比度；实测主题写 `accent: #D8202A`，浅色模式主按钮实际渲染为 `rgb(173,26,34)`（`#AD1A22`），与 Komi 原色差约 21%。
- `material.background` 会触发 `safeAlpha` 把最坏情况的黑/白加入 `surfaces` 参与对比度，进一步拉偏 accent，所以本项目 0.2.4 不敢声明 material.background；同时 `extensionAppearance` 只暴露 13 色，不暴露 accent 衍生变量/阴影/圆角细节（G20），扩展自身 UI 只能硬编码。
- 纸色只能作为 `background`/`surface` 等普通 token 放入模式；三个主题是三个独立条目，Nord 必须切到深色才出现，浅色下显示的是 Day 色。
- 纯主题不能带设置；用户只能在设置页“插件主题”下拉里从扁平列表选一个条目（且该下拉菜单是未主题化的宿主蓝灰）。

**需要宿主给什么**

1. **主题变体轴（axes）**：主题可声明纸色轴与强调色轴（名称、标题、预览色、默认值、允许值），宿主负责渲染选择器并持久化各轴；同一主题实例的 key 形如 `plugin:theme?paper=night&accent=cobalt`。也可扩展 `contributes.themes[]` 的元数据，但要保持 `entry:null` 纯主题仍能自动套用。
2. **强制外观（appearance）**：主题/轴声明 `appearance: light|dark|system-follow|explicit`。纸色为 Night 时强制深色界面、纸色为 Day 时强制浅色，但**纸张本身不随系统切换**；系统深浅只影响可选的非纸色区域或明确声明跟随的项。
3. **精确色策略**：每个 token 可选 `render: exact | auto-contrast`（默认 exact）；`primary` 与 `onPrimary`/`accentForeground` 成对由主题给定；若启用对比度保护，应只作用于文字/图标前景（生成一个独立 `accentForeground`/`accentText` 变量），不要再改写品牌主色。
4. **派生色令牌**：`accentSoft`、`accentTint`、`onAccentTint`、`dangerTint`、`pressOverlay`、`disabledContent`、`disabledContainer`、`scrim` 等由主题提供或由宿主按固定公式派生；不要把派生色写死。
5. **主题设置/选项**：允许主题声明少量非代码选项（开关/枚举，例如 marker、motion 档位），显示在主题详情或外观设置中；纯主题仍保持自动套用。
6. **选择器体验**：主题选择按主题分组，展示 paper × accent 色板、明暗预览、即时生效；未选中项不得使用宿主默认蓝灰（或至少用主题 token 渲染）。

**API 草案（示意）**

```json
{
  "version": "...",
  "appearance": { "mode": "theme", "allowed": ["light", "dark"] },
  "axes": {
    "paper": {
      "title": "纸色",
      "default": "day",
      "values": [
        { "id": "day",   "title": "纸墨", "appearance": "light", "swatch": "#F1EADC", "entry": "themes/papers/day.json" },
        { "id": "night", "title": "深夜纸", "appearance": "dark", "swatch": "#0C0A07", "entry": "themes/papers/night.json" },
        { "id": "nord",  "title": "北境纸", "appearance": "dark", "swatch": "#2E3440", "entry": "themes/papers/nord.json" }
      ]
    },
    "accent": {
      "title": "强调色",
      "default": "crimson",
      "values": [
        { "id": "crimson", "title": "Crimson", "swatch": "#D8202A", "primary": "#D8202A", "onPrimary": "#FFFFFF" },
        { "id": "cobalt",  "title": "Cobalt",  "swatch": "#1F4ED8", "primary": "#1F4ED8", "onPrimary": "#FFFFFF" },
        { "id": "sun",     "title": "Sun",     "swatch": "#F5A300", "primary": "#F5A300", "onPrimary": "#1B150D" },
        { "id": "frost",   "title": "Frost",   "swatch": "#88C0D0", "primary": "#88C0D0", "onPrimary": "#2E3440" },
        { "id": "mono",    "title": "Mono",    "swatch": "#1B150D", "primary": "#1B150D", "onPrimary": "#FFFFFF" }
      ]
    }
  },
  "contrast": { "primary": "exact", "text": "wcag-aa" },
  "options": [
    { "id": "marker", "title": "标题贴纸装饰", "type": "boolean", "default": true },
    { "id": "motion", "title": "动效", "type": "enum", "values": ["full", "subtle", "off"], "default": "full" }
  ],
  "light": { "...13 tokens...": "..." },
  "dark": { "...13 tokens...": "..." }
}
```

**验收**：5 个强调色在 3 纸色下渲染值逐通道等于声明值（或明确标注的派生文字色不同而主色相同）；任意纸色×强调色可独立组合并持久化；Day/Night/Nord 在浅色/深色外观之间切换不丢失；主题详情/切换下拉与宿主默认蓝灰彻底分离。

### 5.2 背景、纹理与程序化装饰（G1–G3）

**现状**

- `backgrounds.app/player/lyrics` 各只能放 1 张 PNG（≤768 KiB），铺法固定 center/cover；同一张图同时用于浅色与深色模式。
- `material.background.shade` 固定 0.82 叠层，即最终底色 = `palette.base*0.82 + image*0.18`；`sampleAppBackground` 用 PNG 的 alpha 加权平均色作 backdrop，因此透明底图案会被底色吞没，必须用一整张不透明图（本项目 0.2.2 才把网格做出来）。
- 不支持平铺（tile/repeat）、定位、多图层、混合模式、per-mode 不同图案、CSS/SVG 图案；不能做整屏点阵、角部网点、速度线 wash、半调叠加。
- `material.background` 一旦声明会触发 `safeAlpha` 调整色板：它按 7:1 文本对比反复上调 shade，并把最坏的黑/白加入 `surfaces`，连带把 accent 拉偏（G2）；不声明时又无法控制纸张底与纹理的叠加关系。这就是当前 0.2.4 只能“不透明底图 + 固定 0.82”的原因。
- 主题不能注入 CSS/DOM/JS（WebView 隔离、无 Tauri IPC）；M12 只覆盖 10 个播放 surface，白名单函数不允许 `url()`/`repeating-gradient`，也没有伪元素装饰或 per-state 过渡。

**需要宿主给什么**

1. **分层背景模型**：每个 surface、每个 Mode（或 Paper）可定义 `base`（paper 色）+ 多个图层（图片/程序化图案/渐变），支持 `repeat`（`repeat`/`repeat-x`/`repeat-y`/`no-repeat`）、`size`（含 `26px 26px` 整数平铺）、`position`、`opacity`、`blendMode`、`mask`；去掉固定 0.82 叠层，允许材质 shade = 0，由主题明确给出每层透明度和叠加顺序；shade 与文本对比检测解耦、装饰层不参与 surfaces 调色（G2）。
2. **显式底色/回退**：背景平均色不再从透明像素推算，主题可显式声明 `backdrop`/`fallbackColor`；或宿主按 Mode 的实际渲染结果计算，避免透明图被吞。
3. **程序化图案原语**：至少支持 `grid`（cell/line/color/opacity）、`dots`（半径/间距/opacity）、`radialMask`（角部网点或渐隐）、`speedLines`（辐条数/角度/长度/渐变）、`starburst` 等；如果宿主不愿做专用图元，应允许**主题作用域 CSS**（见 §5.6），用 `repeating-linear-gradient`/`radial-gradient`/`mask-image`/伪元素实现，并提供包内资源 URL 给 `background-image`。
4. **逐 surface/逐部件装饰位**：可挂在页面根、导航、卡片、列表容器、TopBar、BottomBar、Sheet/Dialog、播放页等的受控装饰层，且明确层级（在内容之下/之上、Multiply 等混合）。
5. **性能与安全**：平铺纹理用 GPU 友好的位图/着色器或 CSS 渐变；限制大面积滤镜/混合；主题包资源总大小建议 ≥8 MiB（或由宿主提供纹理图元），单图上限提高并允许 SVG/WebP；不要把外部 URL 拉入主题。

**API 草案（示意）**

```json
"backgrounds": {
  "app": {
    "mode": {
      "day": {
        "base": "paper",
        "layers": [
          { "type": "pattern", "pattern": "grid", "cell": "26px", "line": "1px", "color": "ink", "opacity": 0.06 }
        ]
      },
      "night": {
        "base": "paper",
        "layers": [
          { "type": "pattern", "pattern": "grid", "cell": "26px", "line": "1px", "color": "ink", "opacity": 0.06 },
          { "type": "image", "src": "assets/dots.png", "size": "5px 5px", "repeat": "repeat", "opacity": 0.046, "blend": "multiply" }
        ]
      }
    },
    "shade": 0,
    "backdrop": "paper"
  }
}
```

**验收**：同一主题在 Day/Night/Nord 有各自正确的网格/点阵；网格间距 26 CSS px、线宽 1 CSS px（参考机实测）；透明底图案不会被吞；不再需要把不透明底图“偷偷”调暗来显示网格；后续要加角部网点/速度线/星芒/半调时不需要再改宿主 CSS 硬编码。

### 5.3 字体与排版（G8、G9）

**现状**

- 仅 3 个字体槽：`ui`、`lyrics`、`mono`，格式 woff2 ≤512 KiB/个，主题包 ≤2 MiB。Anton 的拉丁子集约 18 KiB 可放下，但 Komi 完整字体是 8 套 display（多语言）+ 6 套 Noto Sans 变体 + mono，体积远超 2 MiB。
- 没有语义字阶：宿主 `font-size` 有 1259 处、216 种取值（主要是固定 `--text-N` px 变量），不区分 display/screenTitle/sectionTitle/cardTitle/body/caption 等；UI 字体槽不能自动用于标题层级；主题无法控制行高、字距、大写、数字 tnum、标题字重。
- 不能按脚本/语言选择 display 字体；主题不能禁止合成粗体；M12 属性白名单里没有 `text-transform`。

**需要宿主给什么**

1. **语义字阶令牌**：`--type-display-32/36`、`screen-title-24/28`、`section-title-20/24`、`card-title-16/24`、`item-title-16/24`、`body-14/20`、`reading-16/24`、`caption-12/16`、`mono-12/16`、`label-*`、`overline-11/16`、`stamp-14/16`、`numeral-24/28` 等，组件按 role 引用，而不是散落 font-size。
2. **多字体族与按脚本回退**：可声明多个 family（display/body/mono + 每族脚本集合/权重/样式），宿主按 `appLocale`/文本脚本选字；允许 `font-family` 栈；提供 `FontSynthesis`/`font-synthetic` 控制以禁用假粗体；支持 `font-feature-settings: "tnum"` 或等价数字表格特性。
3. **文字变换**：主题可声明 `uppercaseHeadings`（仅标题类 role 生效、按 locale 决定是否大写、不作用于代码/链接/已标注文本），宿主在各页面标题组件上使用；M12 增加 `text-transform`/`letter-spacing`/`line-height` 支持。
4. **资源预算**：要么把完整多语言字体包内置到宿主（主题只引用字体族名），要么把主题包上限提升到足以容纳 8+6+1 套字体（十几 MB 量级，需增量加载/缓存），并允许字体按需加载（非一次性解压加载）。授权：Komi 使用 Google Fonts（OFL），宿主可预置 OFL 字体包，但需法务确认。
5. **正文/歌词/Markdown**：正文、歌词、Markdown 标题/代码/引用、按钮、输入框都走同一字阶体系，避免插件只改标题而正文仍是宿主默认。

**验收**：在 ru/ar/hi/bn/zh/ja/ko 等 locale 下标题能取到对应 display 字体；标题按开关大写；caption/numeral 使用等宽数字；Anton 400 请求 700 时不会伪造粗体；正文/歌词/按钮/代码全部随字阶变化且无裁切溢出。

### 5.4 形状、描边、硬阴影与按压物理（G4–G6）

**现状**

- 材质 `radius` 可设 0，本项目 0.2.4 已把 surface/row/control 等角色设 0；但宿主 889 处 `border-radius` 中 820 处硬编码：封面 `visual-host-cover` 20px、头像/封面缩略图圆角、主按钮（`primary-action`/播放按钮）圆角/圆形、分段控件选中胶囊、设置图标底座（部分已材质化）、插件市场整页、ActionMenu、下拉、歌词 `p` 14px、安全区 22px 等。
- 描边/阴影上限：材质 stroke 0–2px（Komi 要到 2.5/3/4px）；非 inset 阴影 alpha ≤0.45（Komi 硬阴影 alpha 1，零模糊）；inset ≤0.18；`row`/`control` 这类 repeated 角色会忽略用户 shadow；`material.background` 一开就改色板。
- 无按压几何物理：M12 只做静态 `box-shadow`/`transform`，没有 `transition`、没有 hover/press 状态选择器、没有去 ripple；宿主全局 `indication=null` 式的水波纹控制不存在。
- 封面/图片的宿主组件用内联/硬编码圆角，主题选择器只匹配到 `data-material-role` 元素，覆盖不到伪元素/子元素。

**需要宿主给什么**

1. **全局几何令牌**：`radius`（含 cover/avatar/pill/segmented/sheet/dialog/field 等所有组件）、`stroke` 支持 0–4px（含 0.5 步进）、`shadow` 支持零模糊、alpha 1、任意位移（Komi 1.5–14dp）、`topEdge` 等；所有硬编码组件消费令牌。
2. **状态化样式**：主题可为组件的 `hover/pressed/selected/disabled/loading/focus` 定义位移、阴影、描边变化；宿主实现 InkPress 式按压（内容位移 + 阴影收缩）并在手势布局阶段生效；允许禁用 ripple 并显示主题焦点环（宽度/偏移/颜色/圆角）。
3. **允许覆盖子元素/封面/图片框**：通过稳定 part（`cover`、`avatar`、`artwork`、`segmented-item`、`primary-action` 等）暴露选择器，或把 M12 的部件协议扩展到全局；至少要把封面/头像/占位框的圆角和阴影变令牌。
4. **材质限制放宽**：shadow alpha 允许到 1（或明确 `hardShadow` 快捷类型），支持非 inset 零模糊阴影，允许 repeated 角色设置阴影/位移，允许 stroke 到 3/4px；不要因 `material.background` 自动改动色板。

**验收**：所有页面无宿主硬编码圆角（除明确不参与主题的系统原生控件）；卡片硬阴影偏移/无模糊与 Komi 档位一致；按钮按压有位移与阴影收缩（含 hover 抬升）；无 ripple；焦点环 3px 且对比度足够；截图逐屏比对封面/头像/弹窗/按钮/分段控件。

### 5.5 组件覆盖、弹层与插件市场（G4、G11、G20）

**现状**

- 主题可挂点的 `data-material-role` 仅 38 处、17 个文件；而组件样式分散在 83 个 CSS 文件里，还有大量内联/组件私有 class。
- 插件市场整页（搜索框 `.plugin-search` 11px、列表 14px、条目 13px、图标 10/14px、次要按钮 9px、评分 11px、归属徽章 5px、刷新 9px）与插件主题下拉菜单不在材质覆盖范围；实测下拉菜单仍是宿主默认蓝灰配青色选中边，与主题严重割裂。
- ActionMenu 通过 `createPortal` 挂到 body（`action-menu-portal`），容器虽然能继承 `:root` token，但组件内部写死颜色/圆角/阴影；Sheet/Dialog/Toast 也各有独立样式。
- 宿主 `data-host-trusted`（账户、贡献、合集对话框、插件运行时设置等约 7 个文件）受信任不可被主题影响；但普通弹层又需要主题化，缺少“可主题的普通弹层 vs 不可主题的可信控件”的统一标注。
- 插件自己的标准页/独立页使用 `contributions.css` 等样式，其中 `--surface`/`--text` 等变量未定义、也没有 material 角色；插件 UI 只能硬编码颜色/圆角。这是 G20 要补齐 `--extension-theme-*` 与 `--surface/--text` 别名的直接原因。

**需要宿主给什么**

1. **扩大材质角色覆盖到全部视觉组件**：新增/补齐 `dialog`、`sheet`、`menu`、`dropdown`、`toast`、`tooltip`、`segmented`、`chip`、`badge`、`field`、`icon-button`、`fab`、`progress`、`switch`、`checkbox`、`radio`、`tabs`、`top-bar`、`bottom-bar`、`side-rail`、`page-header`、`card-cover`、`avatar`、`empty-state`、`plugin-market` 等角色或部件，并给每个组件加 `data-material-role`/`data-theme-part` 与状态属性（`data-state="hover|pressed|selected|disabled"`）。
2. **门户弹层主题化（G11）**：所有 createPortal 的弹层容器继承当前主题根属性，补齐 `data-material-role`/`data-theme-scope`，且内部组件走主题角色/变量；材质选择器不限定 `.app-shell` 祖先，`data-host-trusted` 收窄到安装/授权/登录/确认弹层；插件主题下拉、动作菜单、对话框、Toast 不再使用固定蓝灰/红/蓝。
3. **组件全量令牌化**：把圆角、颜色、描边、阴影、字体、间距等硬编码改为变量；如果无法短期全改，提供 §5.6 的受控 CSS 作为逃生通道，并在部件协议里列出可覆盖的 class/part。
4. **可测试的部件清单**：宿主发布稳定 `data-theme-part` 规范与版本，主题开发可对每个部件写 CSS/材质；组件结构变化需版本化，不得静默改 class。

**验收**：在全应用任意页面截图里，除系统原生键盘/状态栏外不存在未主题化的圆角/颜色/字体（逐项审查清单）；插件市场、设置、主题详情、下拉菜单、ActionMenu、Dialog、Sheet、Toast 全部与主题一致；`data-host-trusted` 区域不受主题 CSS 影响。

### 5.6 程序化装饰与主题作用域样式（关键缺口）（G1、G13、G14）

**现状**

- 主题系统没有任何公开的 CSS/JS/DOM 注入能力：主题只能改 13 个 CSS 变量、字体、背景图、图标 PNG 与材质变量；不能用选择器控制组件内部，也不能用 `::before/::after`、渐变或 clip-path 画装饰。
- M12 播放页是唯一接近“主题样式”的协议：支持受控 part + 属性白名单，可见属性包括 border、border-radius、box-shadow、font-family/size/weight、letter-spacing、line-height、transform、background、mask-image 等；但取值函数只允许 linear-gradient、radial-gradient、var、min、max、clamp、calc、scale；**没有 `url()`、没有 repeating-gradient、没有 `text-transform`、没有 transition/animation**；每个布局最多 96 条规则、每条 24 个属性、单值 384 字符。
- M12 的 part 映射已经给出一组稳定锚点（如 `heading`→`.visual-host-title`、`control`→`.visual-host-control.ui-btn`、`art`→`.visual-cover-display-art`），可视为未来全局 `data-theme-part` 的雏形；但它只作用于 10 个播放 surface。
- 程序化装饰是 Komi 识别度的半壁江山：没有整屏网格、角部网点、速度线 wash、星芒、印章、倾斜/错位、按压位移，即使颜色和圆角全对，观感仍只是“黑白漫画风配色”，不是 Komi。

**需要宿主给什么（两种可并行方案）**

**方案 B（推荐 P0）：受控主题作用域 CSS**

- 主题文档增加可选字段（示意）：`"styles": "styles/komi.css"`（主题包内相对路径，仅文本 CSS，≤128 KiB，UTF-8；只允许随主题自动加载，不允许外部 URL/@import/JS）。
- 宿主在注入时**强制作用域**：包一层 `:where([data-extension-theme="<active-id>"])`，并把所有选择器限制在 `data-theme-part` 白名单锚点内；自动处理 `:root`/`html`/`body` 选择器为当前主题根；为门户弹层提供同样的 `data-extension-theme` 包裹（或要求 CSS 不得跨出主题根）。
- 白名单/安全：禁止 `@import`、`url(http…)`、`expression()`、`behavior`；`url()` 只允许包内资源（转换为 `dsh-asset://…`）；禁止匹配 `[data-host-trusted]` 与宿主敏感组件；过滤或限制 `position: fixed`、`iframe`、`javascript:`；声明总大小/规则数上限；CSS 解析失败时回退到纯令牌主题，不影响应用启动。
- 性能：要求动画只用 `transform/opacity`（或提供伪元素阴影），禁止大面积 `filter: blur`；宿主在低端设备可对装饰图层做降级；主题 CSS 变更支持热重载（Android WebView 可刷新、桌面端可 HMR）。
- 部件协议（必须同时提供，否则 CSS 无法稳定）：在每个页面/组件根加 `data-theme-part="<name>"` 与状态 `data-state="hover|pressed|selected|disabled|loading|focus"`；首批至少覆盖 §5.5 列表中的页面、卡片、列表/行、按钮、分段、市场、设置、弹层、Toast、封面/头像/占位、顶/底栏、侧栏。将部件名与 DOM 结构版本化（`themePartsVersion`），并给主题作者一份部件 DOM 说明与示例。
- 允许 CSS 自定义属性：主题声明的 token 已是 CSS 变量；再补充 `--radius-*`、`--stroke-*`、`--shadow-*`、`--type-*`、`--motion-*`、`--font-*`、`--decor-*` 变量，供 CSS 与令牌两条路线共用。
- CSS 能力示例（可达成的 Komi 效果）：`.theme-part="app-shell"::before` 双层 repeating-linear-gradient 画 26px 网格；`[data-theme-part="card"]::after` 画角部 radial-gradient 网点并 mask；`[data-theme-part="topbar"]::before` 画 56 辐条 conic-gradient wash；`[data-theme-part="button"]` 用 box-shadow 4px 4px 0 + transition 做按压位移；`[data-theme-part="stamp"]` transform rotate/skew。

**方案 C（P1，声明式装饰原语）**

- 如果宿主不希望开放 CSS，可提供声明式 `decor`/`patterns`：`contributes.decor` 或主题文档 `decorations`，按 surface + part 挂叠层；图元包括 `grid`、`dots`、`radialFade`、`speedLines`、`wash`、`starburst`、`stamp`、`rotate`、`press`、`focusRing`。
- 优点：安全、跨平台一致、可被宿主预览；缺点：要覆盖 Komi 的 20+ 组件与运行时状态，原语会越来越多，开发成本高于 CSS，且无法表达所有“手作不规则”。适合作为轻量主题/无 CSS 环境的后备，不建议作为唯一方案。

**M12 最小增强（无论走哪条路线都需要）**

- 增加 `text-transform`、`transition-duration`/`transition-timing-function`（或状态变体选择器）、包内 `url()`、`repeating-linear-gradient`、`clip-path`、`mix-blend-mode`，以及 `:hover/:active/:focus-visible` 等状态规则；把这些能力放到全局部件，而不仅是播放页。
- 将布局/装饰 surface 扩展到主页面（至少 app-shell、home、library、search、profile、settings、plugin-market）或提供等价装饰槽（见 §5.8）。
- 支持 `@media (prefers-reduced-motion: reduce)` 与主题的动效档位联动。

**验收**：用主题 CSS 能画出 26px 网格、角部网点、速度线 wash、12 齿星芒、印章斜切、chip 错落旋转、按钮按压/悬停物理、方角封面/头像/分段控件；所有效果只作用于当前主题根与允许部件；打开 `data-host-trusted` 区域外观不变；主题 CSS 注入失败不影响应用启动；能力在不改宿主代码的情况下可由主题作者迭代。

### 5.7 动效（G6、G7）

**现状**

- 宿主 CSS 有 159 处 transition/animation，但主题无法修改时长、缓动、延迟；没有全局 `motion` token，也没有“减少动效”的统一入口。M12 没有 transition。`extensionAppearance` 目前只暴露 `--motion-feedback`/`--motion-panel` 两个值（`theme.ts:311-351`），没有缓动、按压缩放/位移。
- 主题不能关闭宿主 ripple/按压反馈；WebView 的点击高亮/滚动回弹等仍可能破坏纸墨观感。
- 没有主题级动效档位（Komi 的 FULL/SUBTLE/OFF 以及 6 组 spring）。

**需要宿主给什么**

1. **动效令牌**：`motion.level`（full/subtle/off，可作主题选项或轴）、`duration.fast/default/slow`、`easing.standard/emphasized`、`spring.spatial`（CSS 可用 cubic-bezier/linear() 近似）等；组件 transition 改为消费令牌；OFF 时跳过所有非必要动画。
2. **交互反馈控制**：主题可设 `indication: none` 关闭 ripple/点击高亮，改用 CSS/部件定义的 InkPress 与焦点环；保留无障碍焦点可见性。
3. **运行时状态钩子**：`data-state` 与 CSS 伪类（`:active`、`:hover`、`:focus-visible`）至少都能驱动位移/阴影/描边；如果宿主有 JS 驱动的按压进度（Komi 的 layout 阶段），需要向主题暴露等价的 CSS 状态或提供 `pressInset` 令牌。
4. **尊重系统/用户设置**：`prefers-reduced-motion` 与系统动画缩放优先；主题 `motion.level=off` 叠加生效。入场动画、页面转场、数字滚动等要可被主题禁用或替换。

**验收**：主题可切换 full/subtle/off；按钮按压和 hover 有正确位移/阴影收缩；页面转场和弹层入场可关闭；CPU/GPU 占用在低端机不劣化；`prefers-reduced-motion` 下无动画；关闭动画不影响可访问性。

### 5.8 外壳、页面骨架与系统层（G12、G15–G17）

**现状**

- 主应用外壳（首页/搜索/音乐库/我的/设置/插件市场）是固定结构，没有布局/装饰槽；`VISUAL.surfaces` 的 14 个 surface 只覆盖播放器、队列、导航、覆盖层、插件页；布局（M12）只覆盖 10 个播放相关 surface。
- 主题无法控制 Scaffold 整屏网格/点阵、顶底栏分割线/速度线、底栏高度与选中胶囊、桌面侧栏宽度与 kicker；这些是 Komi 识别度的重要组成部分。
- 系统层：主题没有状态栏/导航栏/启动页/桌面标题栏 token；当前 WebView 通过 `color-scheme` 影响状态栏明暗，`theme-color` meta 由主题生成；Android 无显式 system bar 控制，桌面无 titlebar 外观 API。
- 独立页/标准页：WebView 只拿到 `extensionAppearance` 的 27 个键（13 色 + 字体名/字号缩放 + 间距/圆角/控件高度 + 2 个 motion 值），不含 material、背景图、图标/字体资源、阴影、缓动；`--background` 既定页面底色也用于原生底色。桌面端 `decorations:false`、标题栏由 WebView 自绘。无障碍/大屏路径还会降级：高对比/强制色→off，大屏/减透明→static，Android→android（`theme.ts:203-235`、`appearanceRuntime.ts`）。
- 这些能力里“装饰”与“结构”应分开：Komi 的顶栏/底栏是外观 + 固定高度；如果只做样式复刻，可以用 CSS/装饰层实现；如果要完全自定义侧栏/页面布局，则属于 P2 的布局级能力。

**需要宿主给什么**

1. **外壳装饰槽（P0/P1）**：在 app-shell、页面根、TopBar、BottomBar、Sidebar、Sheet/Dialog 等提供稳定 `data-theme-part` 与叠加层；或把主页面加入 widgets/effects 的 surface 列表（如 `app`, `home`, `library`, `search`, `profile`, `settings`, `plugin-market`），允许装饰图层（背景/前景）而不劫持业务交互。
2. **系统外壳契约（P1）**：新增 `systemChrome` 主题块：statusBar（图标明暗/背景/是否透明）、navigationBar（背景/图标明暗/对比遮罩）、edgeToEdge insets、splash（背景/图标/时长）、desktop titlebar（亮暗/背景/高度）。Android 设置 window flags 与 WindowInsetsController；WebView 的 CSS `env(safe-area-inset-*)` 与主题 token 对齐；桌面通过 Tauri window API 设置标题栏外观（Windows immersive dark / macOS appearance）。
3. **状态栏策略与纸色解耦**：Komi 的系统栏只跟 `resolvedDarkTheme`，不跟随纸张选择；BiliMusic 应允许主题声明 `systemChrome.follow = system | appearance | explicit`，并明确 Day/Night/Nord 各自 outcome。
4. **结构级自定义（P2）**：若要求连整个 Scaffold/侧栏/页面结构都像 Komi，需要把布局能力从 10 个播放 surface 扩展到主页面（或提供可插槽的页面骨架）；这属于高风险改动，需保留业务逻辑与可访问性兜底，建议仅在样式复刻完成后评估。
5. **独立页外观注入（G15）与原生小改点**：`appearance.variables` 从 27 键扩到 material/背景/图标/字体/motion/typography；`src-tauri/src/plugin_runtime/page.js:87-100` 的颜色注入与 `page.rs:317-330` 的背景色解析是现成落点。独立页 chrome（G16）与系统栏（G17）再按需推进。

**验收**：整屏网格/点阵、顶底栏 3dp 线/速度线、底栏高度、侧栏 rail、状态/导航栏、启动页、桌面标题栏在 Android + 桌面端符合主题声明；系统栏不随系统深浅误变；主题切换时无闪白/闪黑；安全区内容不被遮挡。

### 5.9 图标、图片、占位与内容装饰（G18）

**现状**

- 图标主题（vector-v1，152 槽，filled 激活态）已满足 Komi 的矢量图标需求，且本项目 0.1.0 已覆盖全部槽位；播放器专用 5 个 PNG 槽（play/pause/previous/next/queue）可由主题提供。
- 宿主图片组件（封面、缩略图、头像、空态）多为硬编码圆角/渐变/图标：Android 上可见占位图标底座为圆角浅蓝卡片、封面带 20px 圆角与柔影；主题无法改占位图标、背景、滤镜、Monogram 文本或封面边框。
- 主题没有空态/插画/占位图槽位；Komi 不用位图，而是 Monogram（display 大写）+ 矢量图标 + 网点滤镜；宿主若只提供图片槽，反而迫使主题塞 PNG，与纸墨矢量风不符。

**需要宿主给什么**

1. **部件化图片容器**：`data-theme-part="cover" / "avatar" / "artwork" / "empty-state"`，把圆角、边框、阴影、背景改为 token/CSS 可覆盖；把占位图标与占位背景分离（允许主题指定占位样式/图标槽）。
2. **占位与 Monogram**：提供“无图时显示首字母/名称缩写”的占位部件（或允许主题声明 `placeholder.mode: icon|monogram|none` 与字体 role），并允许字体/颜色/旋转/边框由主题控制。
3. **图片处理管线（可选）**：暴露可组合的图片过滤/叠加钩子（CSS filter、mask、mix-blend-mode、网点叠加；或声明式 `imageTreatment`），不要让主题生成位图；同时保证性能与缓存。
4. **图标增强**：现有 vector 槽已够用；如需更细，增加 `tone`/`strokeWidth`/`filled` 变体或允许主题在部件 CSS 中控制 `stroke-width`/`color`；保留无图标时回退 Lucide 的策略。

**验收**：封面/头像/占位/空态全部随主题（方角、2.5dp 外框、网点/印墨滤镜、Monogram 字体）；无图时不出现宿主默认圆角图标块；图片加载/失败状态不闪烁；图标与文字基线对齐。

### 5.10 主题选择、预览、设置与开发体验（G15、G19）

**现状**

- 设置页“插件主题”是扁平列表；主题详情页只显示启用/停用/卸载、评分等；没有纸色/强调色色板、没有明暗预览、没有“当前效果”缩略图。
- 该下拉菜单与选中态仍是宿主默认蓝灰配色（实测），说明连主题选择器自身都未主题化。
- 纯主题不能声明设置（`isPureTheme` 限制）；若主题加了 `contributes.settings` 就失去自动套用，用户必须手动启用；轴/选项也无处持久化。
- 主题详情/选择器部分位于 `data-host-trusted`（安装/授权/登录/确认类界面不可被主题覆盖）；应只保留这些安全确认区域不主题化，其余选择器/详情页可主题化，并支持 `themes[].params`、预览缩略图与 `themeOverrides`（G19）。
- 主题开发流程是改文件→打包 `.bmplugin`→市场刷新→安装更新；没有热重载、部件检查器、CSS/对比度校验、截图回归或变体切换工具；主题包 2 MiB / 文档 16 KiB 限制使完整字体/纹理包难以放入。

**需要宿主给什么**

1. **主题选择器升级**：按主题分组，展开纸色 × 强调色轴、明暗预览、当前选中态；选中器本身使用主题 token 或中性可读样式；支持搜索/预览；插件市场/主题详情显示色板与预览图；提供“恢复默认”与按轴重置。
2. **主题选项 UI**：支持主题声明的轻量 options（布尔/枚举/滑块；如 marker、motion、grain）；纯主题自动套用仍生效；选项按主题+轴持久化；支持导入/导出主题配置。
3. **持久化与同步**：每轴独立 key（避免切纸色丢强调色）；多设备同步（若已有云同步）可选包含主题配置；主题卸载/停用后回退默认并保留用户选择以便重装恢复。
4. **开发工具**：`dsh plugin dev`/主题调试模式：热重载、部件 DOM 高亮、CSS 校验、尺寸/对比度检查、主题包大小报告、跨明暗/轴截图回归；提供示例主题与部件文档；允许从本地目录直装主题（无需走市场签名）以便迭代。
5. **资源限制调整**：如字体内置方案不可行，主题包总大小上限提升到 ≥10–16 MiB，单图/字体限制提高并按需加载；仓库/市场签名包体限制同步评估。

**验收**：用户无需切到深色即可选择 Nord/单色墨；纸色与强调色独立切换并持久化；选择器/预览/详情页全部主题化；主题作者可在真机上热重载并通过部件检查器定位问题；打包大小限制不阻塞完整字体/纹理。

## 6. 三条路线对比与推荐

| 维度 | A 全域令牌化 | B 作用域主题 CSS | C 声明式装饰 API |
| --- | --- | --- | --- |
| 达成 Komi 识别度的速度 | 慢（先改完所有硬编码） | **最快**（一份 CSS 即可覆盖组件/装饰/状态） | 中（需逐原语开发） |
| 安全性/隔离 | 高（只改 token/角色） | 需设计（作用域/白名单/禁止外部资源/排除 trusted） | 高 |
| 跨端一致性 | 高（令牌随平台实现） | 依赖各端 WebView/浏览器 CSS 一致性，基本高 | 高 |
| 可维护性 | 高（组件与令牌耦合清晰） | 中（依赖 DOM 部件契约，宿主改版需回归） | 高 |
| 表达程序化装饰/不规则几何 | 差（除非再加 CSS/图案原语） | **强**（渐变/伪元素/transform/过渡） | 中（受原语集合限制） |
| 表达按压物理/状态过渡 | 需新增运行时能力 | **可近似 1:1**（`:active` + transition + 阴影） | 需宿主实现 |
| 主页面结构/系统栏 | 需宿主改造 | 样式可做一部分，结构/系统栏仍不行 | 需宿主改造 |
| 对主题作者门槛 | 低（JSON） | 中（CSS + 部件名） | 低（JSON） |

**推荐：A 为长期基座，B 作为 P0 的加速层；C 作为 P1 的轻量备选。** 具体分工：

- **A（必须做）**：颜色/纸色轴、精确色策略、字体族与字阶、几何 token、背景分层、动效 token、系统壳契约；这些是跨端稳定性的根基。
- **B（强烈建议尽快做）**：主题 CSS + 全局 `data-theme-part` 协议 + 门户弹层主题化。它能立即解决当前 820 处硬编码圆角、插件市场/下拉蓝灰、封面/分段/主按钮、点阵/网点/速度线/星芒/印章/倾斜/按压过渡等绝大多数“最后一公里”，并把开发周期从“改宿主每个组件”缩短到“主题作者写 CSS”。
- **C（可选）**：在 B 的安全模型基础上，为不写 CSS 的主题提供少量高质量原语；不必为了 C 推迟 B。
- **P2**：主页面 Scaffold/侧栏等结构级布局自定义；只有产品确定要连页面结构都像 Komi 时才值得投入。

## 7. 路线图与工作量粗估

以下以 1 名熟悉本仓库前端/主题系统的工程师估算，含实现、真机回归与文档；不含大规模业务重构与法务/字体采购。

### P0：不补就无法称为“完全复刻”的基础能力

| ID | 工作项 | 关键交付/API | 粗估 | 验收要点 |
| --- | --- | --- | --- | --- |
| P0-1 | 主题模型升级：axes、强明暗、精确色、派生色、轻量 options、持久化（G10、G19） | theme doc `axes/appearance/contrast/options`；选择器 key 与存储规范 | 4–7 人日 | 3×5 组合可用且持久化；主色不被自动改；纯主题仍自动套用 |
| P0-2 | 全域部件协议 + 令牌扩张（G4、G11、G20） | `data-theme-part`/`data-state` 规范、部件清单、`--radius/stroke/shadow/type` 变量；补齐所有组件挂点 | 8–14 人日 | 全页面部件覆盖；门户/市场/设置/封面/头像/分段/按钮可控 |
| P0-3 | 背景/纹理分层 + 图案原语 + 无强制 shade（G1–G3） | 背景 layers、repeat/opacity/blend、显式 backdrop、grid/dots/wash 等 | 5–9 人日 | per-mode 网格/点阵/角网点/速度线正确；透明底不被吞 |
| P0-4 | 字阶 + 多脚本字体 + 大写/字距/tnum/禁合成粗体 + 资源方案（G8、G9） | font stacks/scripts、14 role tokens、uppercaseHeadings、font synthesis 控制、内置字体包或放宽限额 | 5–9 人日 | 多语言标题/正文字体正确；无假粗体；资源可加载 |
| P0-5 | 几何/硬阴影/InkPress/焦点环/去 ripple（G5、G6） | 0–4px stroke、0 模糊 α1 阴影、press/hover 位移、indication 控制、focus ring | 4–7 人日 | 全直角、硬阴影、按压收缩、无 ripple、3px 焦点环 |
| P0-6 | 作用域主题 CSS 框架 + 弹层主题化 + 安全边界（G11、G13；路线 B/C + G14） | `styles` 字段、强制作用域、白名单/资源限制、门户根属性、trusted 排除、失败回退 | 6–10 人日 | Komi CSS 原型可运行；trusted 区域不变；注入失败不崩溃 |
|  | **P0 合计** |  | **32–56 人日** | 覆盖约 90–100% 视觉基线 |

> 对应 host-audit 的 P0 集合：**G1、G2、G4、G5、G8、G11、G12**。其中 G12 的全局装饰槽并入 P0-2/P0-6，主页面结构级布局留在 P2；其余 G 号均可在 §4.1 查到。

### P1：显著提升完成度与体验

| ID | 工作项 | 关键交付 | 粗估 |
| --- | --- | --- | --- |
| P1-1 | 动效令牌/档位/减少动效/状态钩子（G6、G7） | motion tokens、full/subtle/off、M12 transition、prefers-reduced-motion | 4–6 人日 |
| P1-2 | 系统外壳与桌面适配（G16、G17；G17 可延后至 P2） | systemChrome（status/nav bar、edge-to-edge、splash、桌面标题栏） | 3–6 人日 |
| P1-3 | 图片/占位/滤镜/封面框/空态部件（G18；host-audit 列为 P2） | cover/avatar/artwork/empty-state、Monogram、image treatment | 3–6 人日 |
| P1-4 | 选择器/预览/主题 options UI/按轴持久化（G15、G19） | 分组选择器、色板预览、主题详情、重置/导入导出 | 3–5 人日 |
| P1-5 | 开发工具与回归 | 热重载、部件检查器、CSS/对比度校验、多模式截图回归、包体报告 | 3–5 人日 |
|  | **P1 合计** |  | **16–28 人日** |

### P2：结构级/生态级

| ID | 工作项 | 粗估 |
| --- | --- | --- |
| P2-1 | 主页面 Scaffold/侧栏/页面骨架可主题（G12；布局 surface 扩展到首页/音乐库/搜索/我的/设置/市场） | 8–15 人日 |
| P2-2 | 声明式 decor/patterns 原语 + 手势联动（G14） | 5–10 人日 |
| P2-3 | iOS/桌面全端对齐与性能调优 | 5–10 人日 |
|  | **P2 合计** | **18–35 人日** |

**最小落地切片（建议 2–3 周先做）**：P0-1（轴/精确色/强明暗）+ P0-3（分层网格/透底）+ P0-4（字阶/大写/拉丁+中文主字体）+ P0-6（作用域 CSS + 首批 20 个部件 + 门户）+ P0-5 的按钮/卡片/按压部分。完成后即可把主题 0.2.x 升级为接近 Komi 的完整视觉，剩余组件按部件逐个补 CSS 即可，不必每次改宿主。

## 8. 验收清单（宿主侧）

### A. 主题与色板（G2、G10、G19）
- [ ] 3 纸色 × 5 强调色可组合，逐通道输出精确值；主色不被 `legible/safeAlpha` 自动改写。
- [ ] `onPrimary` 按强调色取白/深色；Crimson/Cobalt 白字、Sun 深字、Frost 深字、Mono 反色正确。
- [ ] Day/Night/Nord 与系统深浅解耦；强制外观后系统切换不改变纸张；主题选项与轴按主题持久化。
- [ ] 切换纸色/强调色后所有页面（含门户、插件市场、设置）即时更新，无闪烁/无残留旧色。

### B. 背景与程序化装饰（G1–G3、G13、G14）
- [ ] 网格：26 CSS px 间距、1 CSS px 线宽，Day/Night/Nord 各自底色/线色/透明度正确。
- [ ] 透明底图案不会被 backdrop 吞掉；无需用不透明整图变通；无固定 0.82 偷改色。
- [ ] 可选整屏点阵、角部网点（渐隐 mask）、halftone Multiply、速度线 wash、星芒、Stamp 斜切、徽章旋转与贴纸溢出均可在主页面及详情/弹层出现。
- [ ] 装饰不妨碍可读性、滚动性能与点击命中；可关闭/降级。

### C. 形状/硬阴影/按压物理（G4–G6）
- [ ] 全应用无剩余宿主硬编码圆角（含封面、头像、占位、主按钮、分段控件、底部栏胶囊、弹层、菜单、Toast）。
- [ ] 卡片/按钮/弹层零模糊硬阴影偏移正确；无 alpha 降低/截断；相邻元素不被遮挡（内边/层叠顺序正确）。
- [ ] 按钮/可点表面具备按下位移+阴影收缩、hover 抬升；无 ripple/点击高亮；焦点环 3px 可见且可访问。

### D. 字体与排版（G8、G9）
- [ ] 14 个 role 在正文/标题/按钮/输入/歌词/Markdown/代码中一致生效；标题大写开关生效且不影响代码/链接。
- [ ] 8 套 display 按语言/脚本回退；body/mono 正确；Anton/Mono 请求粗体不产生假粗体；tnum 数字对齐。
- [ ] 文字无溢出/遮挡；`text-multiplier`/用户字号设置与主题字阶兼容。

### E. 组件/弹层/覆盖（G4、G11、G20）
- [ ] 插件市场、主题详情、设置页、账号/贡献/合集 Dialog、ActionMenu、插件主题下拉、Sheet、Toast 全部主题化。
- [ ] `data-host-trusted` 区域在主题 CSS 下外观与行为不变。
- [ ] 38 个现有材质挂点之外的新部件（至少 §5.5 清单）有稳定 `data-theme-part` 与状态属性，并有版本化文档。

### F. 外壳与系统（G12、G15–G17）
- [ ] 顶/底栏分割线与装饰、底栏高度/选中胶囊、桌面侧栏 rail、Scaffold 背景均符合主题。
- [ ] 状态栏/导航栏/edge-to-edge/splash/桌面标题栏按 `systemChrome` 生效，不随系统深浅误变；安全区正确。
- [ ] 桌面/Android 两端至少目标平台一致（iOS 若不在范围需明确）。

### G. 动效与可访问性（G6、G7）
- [ ] full/subtle/off 三档生效；关闭动效时无入场/转场/按压动画；`prefers-reduced-motion` 生效。
- [ ] 对比度检查（文本/图标/焦点环）通过；触摸目标尺寸不因样式变小；键盘导航可见。

### H. 工程质量
- [ ] 主题 CSS 作用域隔离/资源限制/失败回退通过安全评审；无外部资源/脚本执行。
- [ ] 主题包大小限制满足完整字体/纹理需求；热重载与截图回归可用；部件变更需版本号与迁移说明。

## 9. 现有契约已达成 vs 仍需宿主（对照当前交付）

| 能力 | 当前契约下（已落地 0.2.4 / 图标 0.1.0 / 播放页 0.1.2） | 仍需宿主 |
| --- | --- | --- |
| 纸色与网格 | Day/Night/Nord 三套主题；26px/1px 网格通过不透明 PNG + 0.82 叠层实现；纸色与 chrome/cards/rows/controls 可统一为 paper 色 | per-mode 图层、平铺、透明图、显式 backdrop、点阵/网点/速度线/星芒等程序化装饰（G1–G3、G14） |
| 强调色 | 可改单色/北境/纸墨三套的主题色，但实际渲染经 `legible` 调色（Crimson #D8202A→#AD1A22） | 原始品牌色、5 强调色独立轴、onPrimary 配对、派生色（G2、G10、G19） |
| 圆角/阴影 | surface/row/control 半径 0；卡片/浮层内阴影不压邻项；设置图标底座方形 | 封面/头像/主按钮/分段胶囊/插件市场/菜单/弹层等 820 处硬编码圆角；零模糊 α1 硬阴影；按压位移；去 ripple（G4–G6） |
| 分割线 | 删除 row.divider 后宿主开关控制列表分割线（显示/隐藏验证通过） | 行分割 2.5dp、5dp 选中竖条、顶/底栏 3dp 线与装饰（G4、G5） |
| 字体 | ui=Anton 拉丁子集（标题拉丁/数字），可以写中文回退系统字体 | 14 角色字阶、多脚本 8+6+1 套字体、大写/字距/tnum/禁合成粗体、资源上限（G8、G9） |
| 图标 | 152 槽矢量图标（含 filled 激活态）；白色 APK 启动器图标为构建期产物 | 图片/封面/头像/占位/空态/Monogram/滤镜/封面框（G18） |
| 播放页 | M12：直角、2px 墨线、硬阴影、排版、方形封面不溢出（0.1.2） | 主页面不可用 M12；M12 无 transition/url/repeating-gradient/text-transform（G12、G13） |
| 选择器 | 设置页可切换主题/图标风格；插件市场可装/更新 | 分组/轴/预览/主题化选择器/主题 options/热重载（G15、G19） |

## 10. 附录：证据与文件索引

- 本报告：`host-capability-research.md`
- Komi 能力证据清单（9 域、约 60 项、5 难点）：`komi-manga-inventory.md`
- 宿主能力审计（详细证据、源码行号、组件扫描）：`host-capability-audit.md`
- G1–G20 缺口/优先级索引见本报告 §4.1；`host-capability-audit.md` §3 是逐条原始证据，§3.1 列出未文档化挂点。
- 审计局限：host-audit 为静态源码/文档核查，未在全端逐项实跑；未展开 `extensions-settings.css` 全文、`large-screen`/`car` 完整主题与插件市场服务端组件独立样式。
- 代表性截图见 `screenshots/`；主题/图标/播放页原型包可按需提供。
- 宿主源码基线：BiliMusic 0.6.3（tag v0.6.3）；插件 SDK：BiliMusic 0.6.3 插件 SDK。
- 真机验证：Android 真机（1260×2800，DPR 3.5）与参考机（1440×3200，DPR 4）；用于核对网格 26px/1px、纸色 #F1EADC/#F0EADD 等。

---

**一句话总结**：把主题从“13 色换肤”升级成“**全域令牌 + 变体轴 + 分层纹理 + 受控主题样式/部件协议 + 状态化动效 + 系统外壳**”，BiliMusic 才能真正复刻 Komi Store 的 Manga 灵魂；其中**受控主题 CSS + 稳定部件协议**是投入产出比最高、最应先做的能力。
