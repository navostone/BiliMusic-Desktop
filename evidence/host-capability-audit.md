# BiliMusic Desktop 0.6.3 宿主视觉/主题能力边界与扩展点证据清单

> 用途：支撑《完整复刻 Komi Store Manga 还需宿主给插件什么能力》报告。
> 基线：`BiliMusic 0.6.3 源码`（v0.6.3 tag）。只读核查，未改宿主源码。
> 证据约定：`路径:行号` 为源码/文档精确位置；数值均来自契约或运行时实现。
> 作用域约定：**【全局】** = 作用于整个应用 Web 文档（含未挂 player 布局的页面）；**【播放页】** = 仅经 `VISUAL_SURFACE_LAYOUT_CANDIDATES` 挂载的播放器/歌词/迷你窗等表面；**【独立页】** = 插件 WebView 页面；**【trusted】** = 宿主安全 UI 子树，强制回退宿主默认外观。

## 0. 结论摘要

- 宿主**没有**给插件注入任意 CSS/JS/DOM 的入口；现有视觉扩展只有 5 类：全局主题文档（13 token + 3 资源槽）、全局图标主题、全局材质 bindings（20 个角色）、仅播放表面的 M12 视觉布局/presentation、以及由视觉选择器挂载的 widgets/effects（纯 JSON 声明式）。
- 主题颜色可全局覆盖，但**材质角色只能覆盖宿主已打 `data-material-role` 的组件**；大量组件（主按钮、搜索框、分段控件、封面/头像、插件市场 UI、popover/portal 弹层、以及 `visual-composition.css`/`visual-motion.css` 的特效层）硬编码 radius/背景/阴影/模糊，主题管不到。
- 背景只有 3 个单图槽（app/player/lyrics），light/dark 共用；全屏 app 背景叠 0.82 默认 shade，且 `safeAlpha` 会把 shade 抬高到与最坏像素 7:1 对比，纸纹/网点的可见度与对比度受双重限制。
- 字体只有 ui/lyrics/mono 3 槽、单文件 WOFF2 ≤512KiB，无 display 槽、无按脚本/字重细分、无排版（全大写/字距/字号）token。
- 图标主题 vector-v1 有 152 个语义槽位，覆盖良好（但 PNG 位图槽仅 5 个；不支持滤镜/渐变/外链）。
- M12（0.6.3 新增）可在**播放页相关表面**突破材质上限：完整外部布局 + `presentation` 规则（3px 描边、alpha 1 硬阴影、0 圆角、字距/文字阴影/按压缩放），但**不能**改主壳/列表/设置/插件页，且不支持 `animation`/`transition`/`text-transform`/`background-image`/`backdrop-filter`。
- 大量组件样式与全部 portal 弹层处于主题作用域的盲区：主题变量挂在 `:root` 可继承，但角色选择器依赖 `[data-material-role]`/`[data-theme-paint]` 与 `.app-shell` 祖先，trusted 子树又整体重置。

## 1. 现有公开能力（含作用域与精确限额）

### 1.1 主题文档（全局，契约：`packages/plugin-sdk/theme.mjs`，文档：`docs/plugin-platform/SDK.md`）

| 能力 | 契约/数值 | 证据 |
| --- | --- | --- |
| 语义色 | 13 键：`background` `surface` `surfaceRaised` `textPrimary` `textMuted` `border` `accent` `accentForeground` `selection` `focus` `danger` `warning` `success`；仅 `#rrggbb`（不透明 6 位 hex） | `packages/plugin-sdk/theme.mjs:4`、`:17-19` |
| 文档结构 | 顶层只允许 `light`/`dark`/`fonts`/`icons`/`backgrounds`/`material`/`recipes`/`bindings`/`values`；拒绝重复键；light/dark 可只出一套，缺项回退宿主默认 | `packages/plugin-sdk/theme.mjs:17-19,43-47,56-113`；`docs/plugin-platform/SDK.md:125` |
| 大小限额 | 主题 JSON ≤16KiB；整包资源 ≤2MiB；字体每槽 ≤512KiB；图标每槽 ≤64KiB；背景每幅 ≤768KiB | `packages/plugin-sdk/theme.mjs:10-16`；`SDK.md:127` |
| 资源槽 | fonts：`ui`/`lyrics`/`mono`（WOFF2，头 `wOF2`）；icons：`play`/`pause`/`previous`/`next`/`queue`（PNG ≤128×128）；backgrounds：`app`/`player`/`lyrics`（PNG ≤2048×2048） | `packages/plugin-sdk/theme.mjs:5-9,116-124`；`SDK.md:127` |
| 资源路径 | 必须 `assets/` 或 `themes/` 前缀；字体 `.woff2`，其余 `.png` | `packages/plugin-sdk/theme.mjs:17-19,43-47` |
| 清单入口 | `contributes.themes` ≤25 项、`contributes.iconThemes` ≤25 项；entry 须为资源路径 `.json`（themes 允许 assets/views/themes 下；iconThemes 仅 themes/icons 下） | `packages/plugin-sdk/contract.mjs:2129-2130` |
| 主题声明 ID/标题 | `id` `^[A-Za-z0-9_.-]{1,64}$`，`title` ≤120 | `src/features/plugins/theme.ts:63-66` |
| 纯主题插件 | `entry === null` 且 `contributes` 仅 `themes`；可自动启用/自动选中 | `src/features/plugins/theme.ts:68-70`；`src/features/plugins/appearanceRuntime.ts` |

**作用域**：主题装配到 `document.documentElement`（`createExtensionTheme(root, document)`，`root = document.documentElement`），所以**全局**；但 `[data-host-trusted]` 子树被强制复原（见 1.8 与 2.3）。light/dark 两套配色由宿主 `data-theme` 切换，插件不能按页面/表面分别指定。

### 1.2 颜色校准（渲染期，插件不可绕过）

| 机制 | 规则与数值 | 证据 |
| --- | --- | --- |
| 亮度门槛 | `surface`/`background`/`surfaceRaised`：dark 亮度 ≤0.12、light 亮度 ≥0.62，否则回退默认色 | `packages/plugin-sdk/material-render.mjs:120-153` |
| 对比度门槛 | `textPrimary`/`accent`/`textMuted`/`danger`/`warning`/`success` 对 surface 须 ≥4.5:1；`focus` ≥3:1；`selection` 对 `textPrimary` ≥4.5:1；`accentForeground` 对 `accent` ≥4.5:1 否则取黑/白 | `packages/plugin-sdk/material-render.mjs:120-153` |
| `legible()` | 以 5% 步进向黑（light）/白（dark）混色直到对比度达标（启用材质 bindings 时） | `packages/plugin-sdk/material-render.mjs`（legible 段） |
| `safeAlpha()` | 把「最坏像素」（dark 为 `#fff`、light 为 `#000`）加入 surfaces，逐步提升 alpha 直到对比度 ≥7:1（最多 100 步，1% 步进）；这就是 Day 0.45→0.64、Night 0.5→0.68 的来源 | `packages/plugin-sdk/material-render.mjs`（safeAlpha/fillValue 段）；`docs/plugin-platform/THEME_MATERIALS.md:35-43` |
| 保护纱（contrast veil） | `fill` 混合结果对最坏像素对比 <7 时叠加半透明保护层，report 记 `contrast veil N`；每层最多 100 步 | `packages/plugin-sdk/material-render.mjs:163-192` |
| 派生边框/选区 | `border` 缺省 `opacity(textPrimary, 0.15)`；`selection` 不达标时 `opacity(textPrimary, 0.1)` | `packages/plugin-sdk/material-render.mjs:120-153` |

### 1.3 材质（`material.bindings` / `recipes` / `values`，全局，0.6.2+）

契约：`packages/plugin-sdk/materials.mjs`、`packages/plugin-sdk/material-render.mjs`、`docs/plugin-platform/THEME_MATERIALS.md`、`docs/plugin-platform/SDK.md:129`。

- **角色白名单**（20 个）：`canvas`、`surface`、`surface.featured`、`surface.card`、`surface.group`、`surface.tile`、`chrome`、`chrome.header`、`chrome.sidebar`、`chrome.playback`、`chrome.navigation`、`overlay`、`row`、`control`（`packages/plugin-sdk/materials.mjs:4`）。
- **状态**：`hovered`/`pressed`/`selected`/`disabled`；只能写 `fill`、`opacity` 两属性（`materials.mjs`；`THEME_MATERIALS.md:110`）。优先级 禁用 < 按下 < 选中 < 悬停（`THEME_MATERIALS.md:94`）。
- **每角色属性**：`fill`、`opacity`、`radius`、`blur`、`stroke`、`divider`、`shadow`、`glass`（`materials.mjs:33`）。
- **fill**：最多 3 层；`solid` 或 `linear-gradient`/`radial-gradient`，2–8 stops，`at` 严格递增 0–1；颜色为 `#rrggbb` 或 6 个语义色或 `mix[x,y,f]`（`materials.mjs:54,68-70,150-151`；`THEME_MATERIALS.md:150-155`）。
- **radius**：0–32；`row`/`control` ≤16；`chrome`/`canvas` 的 radius 被忽略（保留宿主几何，report 记 `host geometry retained`）（`materials.mjs`；`material-render.mjs:251-273`）。
- **stroke/divider**：width 0–2，`edge` 仅 `inside`（`materials.mjs:34-44`）。
- **shadow**：≤2 层；`x`/`y` ±16、`blur` 0–32、`inset` bool；渲染强制 alpha 上限 **inset ≤0.18、非 inset ≤0.45**；`row`/`control` 的 shadow 直接省略（repeated）（`materials.mjs:45-46`；`material-render.mjs:218,234-244`）。
- **glass**：`{rim: 0–1, refraction: bool}`；`refraction` 仅 `chrome`；`chrome.glass` 时生成 `--bm-glass-filter = blur(max(8, chrome.blur ?? 12)) saturate(1.45)`（`materials.mjs:79-80,189-190`；`material-render.mjs:266-271`）。
- **blur**：`chrome` ≤20、`overlay` ≤32、`panel` 不允许 blur、背景 0–64；**仅 chrome（非 Android、非 `chrome.sidebar`）与 overlay 且在 `profile !== static` 时启用**；Android 下 chrome filter 置 `none`；reducedTransparency/车机/TV/无 backdrop-filter → `static`（`materials.mjs:174-176,191`；`material-render.mjs:266-314`；`THEME_MATERIALS.md:142-143,162-163`）。
- **background**：`material.background.source` 为 `'app'`（包内 PNG）或 `'nowPlaying'`（跟随当前封面，无封面回退 app）；`shade` 0–1 或 3 值数组（top/mid/bottom），默认 0.82；`blur` 0–64；`saturation` 0–2（`theme.mjs:25-36`；`THEME_MATERIALS.md:17-25,35-43`）。
- **chrome/overlay/panel 默认**：chrome opacity 0–1、blur 0–20（默认 0.8/0）；overlay opacity 0–1、blur 0–32（默认 0.94/0）；panel opacity 0–1（`THEME_MATERIALS.md:35-43`）。
- **复用**：`values` ≤64、`recipes` ≤32、引用嵌套 ≤8 层；名字 `^[a-zA-Z][a-zA-Z0-9_-]{0,47}$`；每模式 ≤256 绘制单位（`THEME_MATERIALS.md:94-95`）。
- **parts 产物**：角色名 + `surface-glass`/`chrome-continuous`/`chrome-glass`/`chrome-refract`（`material-render.mjs:278-314`），写入 `documentElement.dataset.themePaint` 与 `data-theme-material`。
- **落点选择器**（`src/styles/material-roles.css`，全局但需 DOM 角色标注）：
  - `canvas` / `surface*` / `overlay` / `row` / `control` 通过 `:root[data-extension-theme][data-theme-paint~='<role>'] [data-material-role='<role>']` 命中；`overlay` 排除 `[data-host-trusted]`（`material-roles.css:1-100`）。
  - `control` 仅命中 `.segmented-tabs[data-material-role='control']`、`[data-material-role='control']`、`.ui-btn-ghost`、`.ui-select`、`.search-field`；**不包含** `.ui-btn`、`.ui-btn-primary`、`.ui-btn-secondary`（`material-roles.css:91-97`）。
  - `chrome` 驱动 `.rail`/`.library-panel`/`.topbar`/`.player-dock`（`src/styles/theme-material.css`）；`surface-featured` 隐藏 `.hero-ambient`（`theme-material.css`）；`surface-tile` 作用 `.settings-icon`（`material-roles.css`）。
  - `overlay` 在 `theme-material.css` 中仅覆盖 `.queue-drawer`、`.action-menu-panel`、`.collection-dialog`；sticky toolbar 用 overlay/chrome fallback。

### 1.4 主题运行时与全局 CSS 变量（`src/features/plugins/theme.ts`）

- 配色映射（`:19-33`）：`background→--base`、`surface→--panel`、`surfaceRaised→--panel-raised`、`textPrimary→--ink`、`textMuted→--muted`、`border→--line`、`accent→--cyan`、`accentForeground→--extension-theme-accent-text`、`selection→--extension-theme-selection`、`focus→--extension-theme-focus`、`danger/warning/success→--extension-theme-{danger,warning,success}`。
- 派生 shade（`:40-42`）：`--extension-theme-app-shade = shade===1 ? background : opacity(background, shade)`（shade 取 `material.shade`，缺省 0.82）；`--extension-theme-player-shade = opacity(surface, 0.84)`；`--extension-theme-lyrics-shade = opacity(background, 0.88)`（固定常数，与 material.shade 无关）。
- 资源变量：`--extension-theme-backgrounds-{app,player,lyrics}`、`--extension-theme-icons-{slot}`、`--extension-theme-font-{ui,lyrics,mono}`；`root.dataset` 记 `extensionTheme`、`themePaint`、`themeMaterial`、`extensionThemeIcons`、`extensionThemeBackgrounds`、`extensionThemeFonts`（`:262-301`）。
- 全局 CSS（`src/styles/extension-theme.css`）：`:root[data-extension-theme]` 设 `--brand-accent`/`--blue`/`--faint`/`--range-track`/`--lyric-active`/`--lyric-unsung`/`--extension-accent-{tint,hover,foreground}`，并覆盖一批宿主组件配色（`.hero`、`.collection-primary`、`.primary-action`、`.search-field`、`.settings-card`、`.theme-options` 等）；`.app-shell` 背景 = `linear-gradient(app-shade, app-shade)` 叠 `backgrounds.app center/cover`；`.player-dock` 用 `backgrounds.player`；`.lyrics-view`/`.immersive-backdrop` 用 `backgrounds.lyrics`；图标 5 槽用 mask 替换。作用域全部为 `:root`，**全局**。
- **启动快照**（`:47-57`）：localStorage key `bilimusic-extension-theme-boot` 保存 `{v:1, plugin, themeId, appBackdrop, light, dark}` 两模式 paletteTokens（含 shade/material.tokens），**不存封面**。
- **应用背景取色**（`:85-114,237-260`）：对 `backgrounds.app` 画到 16×16 canvas，按 alpha 加权平均 RGB 得单一 backdrop hex，`appCanvasColor = mix(base, backdrop, shade)` 写 `--extension-theme-app-color` 与 `<meta name=theme-color>`；`--extension-theme-app-backdrop` 为单色，不是模糊图。
- **字体**：`FontFace('BiliMusicExtension-' + slot, bytes)` 加载并 `document.fonts.add`，设 `--extension-theme-font-{slot} = "'BiliMusicExtension-…'"`；失败静默；仅 3 槽（`:262-301`）。
- **profile**（`src/features/plugins/appearanceRuntime.ts`）：`moreContrast || forcedColors → off`；`!filters || layout==='large' || reducedTransparency → static`；`platform==='android' → android`；否则 `standard`。高对比时跳过调色板/背景取色，保留旧 palette（`theme.ts:203-235`）。
- **偏好 key**：`bilimusic-extension-theme`（值 `plugin:themeId`），默认 `default`；选择事件 `bilimusic-extension-theme-selected`。
- **对外外观导出**（`extensionAppearance(root)`，`:311-351`）：仅 27 个键（值 ≤128 字符）：13 个颜色（`--background/--surface/--surface-raised/--text/--muted/--line/--accent/--accent-foreground/--selection/--focus/--danger/--warning/--success`）、`--font-body`、`--font-control`、`--text-scale`、`--space-xs/sm/md/lg`、`--radius-control`、`--radius-panel`、`--control-height`、`--motion-feedback`、`--motion-panel`。半径特例：`--radius-panel` 优先从 `--bm-surface-radius` 读、`--radius-control` 优先从 `--bm-control-radius` 读（`:313-316,346-347`）。**不含** material 角色 token、背景图/图标/字体槽位、accent 变体、阴影、缓动、密度、平台。
- **覆盖的宿主 CSS 规模**：`src/styles/theme-material.css`（365 行）、`material-roles.css`（274 行）、`extension-theme.css`（204 行）；宿主其余组件通过 `--panel/--panel-raised/--base/--ink/--muted/--line/--cyan` 等基础变量间接随主题变色，但**几何/阴影/模糊不跟随**。

### 1.5 图标主题（全局）

- 清单：`contributes.iconThemes` ≤25、entry 在 `themes/` 或 `icons/` 下 `.json`、≤256KiB（`contract.mjs:2130`；`theme.mjs:125`）。
- 格式 `vector-v1`：顶层仅 `format`/`defaults`/`icons`；`defaults` 仅 `viewBox`/`mode`/`strokeWidth`/`strokeLinecap`/`strokeLinejoin`；每图标 1–16 条路径，`d` ≤8192 字符且只允许路径命令/数字/标点/空白；颜色 `none | currentColor | #RGB | #RRGGBB | #RRGGBBAA`；`viewBox` 4 个有限数且后两个 >0；`strokeWidth>0`；`linecap` butt/round/square；`linejoin` miter/round/bevel；`fillRule` nonzero/evenodd；`opacity` 0–1；支持 `filled`（实心态，在 active/aria-pressed/liked 等时切换）、`darkFill`/`darkStroke`（`theme.mjs:184-197`；`src/shared/icons.tsx:211-278`）。
- **不支持**：SVG 滤镜、蒙版、渐变、外链、多文件/位图（`docs/plugin-platform/ICON_THEMES.md`）。
- 槽位：`ICON_THEME_SLOTS` 共 152 个（`contract.mjs:314`），宿主 `HOST_ICON_SLOTS` 143 个；主题独有 9 个 `folder-pattern-1..8`、`theme-system`。
- 运行时：`AppIcon` 在 `TrustedSurface` 外读取 `useExtensionIconTheme`，命中则用 `VectorIcon`，否则回退 Lucide；**全局**生效，trusted 子树内禁用（`src/shared/icons.tsx:170-176`）。`ThemeControlIcon` 只有 `play/pause/previous/next/queue` 5 个控制键支持 PNG 位图（`src/shared/ThemeControlIcon.tsx`；`extension-theme.css:173-193`）。
- 设置：`selectedIconTheme` 是独立偏好，UI 在 `PluginIconThemeSetting.tsx`/`PluginDetails.tsx:81`/`large-screen/Settings.tsx:94`；桌面端图标主题变更会向 WebView 发 `ICON_THEME_CHANGED` 事件（`host.ts:525-528`）。

### 1.6 M12 视觉布局与 presentation（仅播放表面；0.6.3 新增）

契约：`packages/plugin-sdk/contract.mjs`（`VISUAL`）、`docs/plugin-platform/M12.md`、`docs/plugin-platform/PROTOCOLS.md`。

- **生效表面（surface）**：`src/features/visual/layoutSurface.ts:36-50` 的 `VISUAL_SURFACE_LAYOUT_CANDIDATES` 只映射 `player`、`player-bar`、`compact-player`、`lyrics`、`immersive`、`mini-player`、`mini-player-window`、`floating-lyrics`、`large-screen`、`large-screen-dock`；`queue`/`navigation`/`overlay`/`plugin-page` 虽在 `VISUAL.surfaces` 清单中，但没有替换候选。挂载点：`src/app/App.tsx:964,1271`、`src/features/player/MiniPlayer.tsx:151,336`、`src/large-screen/Player.tsx:207,210,640`、`src/features/lyrics/FloatingLyricsLayoutView.tsx:28`、`src/features/settings/CompositionPreview.tsx:499`（预览）。**不能改**主页面、音乐库列表、设置、发现页、插件市场、标准页。
- **内置基底**（10 个，`contract.mjs:812-1500`）：`player@1`（17 区：`player.back/actions/cover/title/lyrics/overlay/collapse/favorite/mode/transport/lyrics_toggle/queue/progress/accessory/toolbar/volume/commands`，`:1361-1379`）、`player-bar@1`（11 区，`:1468-1480`）、`compact-player@1`（18 区，含 `player.primary(requiredAction=playPause)`）、`lyrics@1`、`immersive@1`、`mini-player@1`（仅音量附件）、`mini-player-window@1`、`large-screen@1`（22 区，仅 car）、`large-screen-dock@1`（仅 car）、`floating-lyrics@1`（仅 `lyrics.content`，接受 `text.line`/`text.word`）。`M12.md:25` 列出 `player@1` 公开区域。
- **派生布局**：`base` 指向已公开内置基底 + `adjustments`（`replace`/`hide`/`remove`/`move`），只能单层引用；不得占用基底其他已登记区域 ID（即使已被 hide/remove）；带 `requiredAction` 的受保护区域必须保留同 id 同动作（`M12.md:69-99`；`contract.mjs` `layoutDerivation`）。派生 `minAppVersion ≥ 0.6.3`。
- **宿主控件白名单**：`VISUAL.hostControls` 19 个：`playPause, play, pause, previous, next, seek, volume, queue, favorite, lyrics, mode, speed, back, close, expand, collapse, cover, title, duration`（`contract.mjs:1673`）；未知/私有/跨类别宿主引用一律拒绝（`M12.md:104-110`）。
- **presentation 部件白名单**：`surface/background/node, heading*, control/control.pressed, track.*, queue.*, lyrics.*, decoration, paths, shape, dial.*, transport, playPause, queue.icon/label, select, status, progress.*, previous/next/favorite/art` 等（`contract.mjs:637-762`）。
- **presentation 属性白名单**（约 60 项）：含 `background`、`border*`、`border-radius`、`box-shadow`、`color`、`fill`、`filter`、`flex*`、`font-family/size/weight`、`gap`、`grid*`、`height/width`、`inset`、`letter-spacing`、`line-height`、`margin*`、`mask-image`、`max/min-*`、`object-fit`、`opacity`、`overflow`、`padding*`、`place-items`、`pointer-events`、`position`、`stroke`、`text-align/overflow/shadow/wrap`、`transform`、`visibility`、`white-space`、`z-index`；**没有** `animation`、`transition`、`text-transform`、`background-image`、`background-size`、`backdrop-filter`、`cursor`、`translate`（`contract.mjs:637-762`；报告 §11.2 已核）。
- **presentation 函数/token**：函数仅 `linear-gradient`/`radial-gradient`/`var`/`min`/`max`/`clamp`/`calc`/`scale`；token 仅 9 个：`--layout-ink`、`--layout-accent`、`--layout-face`、`--layout-face-alt`、`--layout-accent-soft`、`--text-12`、`--text-14`、`--text-15`、`--part-size`；规则值字符集严格、禁 URL/转义/选择器/at-rule；`rules` ≤96、每条 `set` ≤24、值 ≤384 字符（`contract.mjs` `VISUAL.presentation`；报告 §11.2）。默认 token 跟随主题（`--layout-accent=var(--cyan)` 等，`src/features/visual/layout.ts:653`）。
- **通用视觉限额**（`contract.mjs:765-785`）：manifestEntries 50、documentBytes 65536、tracks 64、keyframes 128、nodes 256、depth 12、params 64、paths 64、pathPoints 64、masks 32、gradientStops 8、states 32、transitions 128、gestures 16、bindings 16、layoutNodes 256、breakpoints 6、variants 12、presetEntries 64。
- **运行实现**：`src/features/visual/VisualLayoutView.tsx`、`layoutViewTree.tsx`、`layoutPartRules.ts` 把白名单属性转成 scoped CSS/内联 style；`LayoutPresentationBoundary.tsx:7-10` 注入 `<style>`（基于 `[data-presentation=id] [data-layout-id=...]` 的部件映射，`layoutPartRules.ts:41-61`）；无 DOM/JS 访问。`.presentation-boundary` 带 `overflow:hidden`（`visual-composition.css:1512`），根阴影会被裁切。
- **widgets/effects/presets**：`contributes.layouts/widgets/effects/presets` 各 ≤50，纯 JSON；`effects` 文档结构 `{schema, match:{role,intent,surface?,region?}, driver, tracks}`（`compiler.ts:1024-1063`），由宿主执行器驱动（`src/features/visual/presentation.ts:403-437`），reducedMotion 时回退（`presentation.ts:428`）；主程序只随视觉表面/预览挂载，未发现主界面通用 effect 注入点。`capabilities` 未实现项：`render.worker`/`platform.snapshot`/`platform.native-window`/`window.floating`/`render.shader`。
- **presets**：`layout` 只能指向插件布局，不能指向 `host/controls/*`；`bindings` 可绑定公开宿主控件或本包/已授权小组件；`params` 只放公开外观参数（`M12.md:100`）。
- **授权边界**：引用 `host/controls/*` 只配置公开参数/布局/手势，不把播放器对象、私有快照、数据库/媒体地址、窗口或任意调用入口交给插件（`M12.md:358-359`）；预览只读本地样本（`M12.md:361`）；导出只含公开引用/参数/布局覆盖（`M12.md:365-367`）。

### 1.7 其他插件 UI 扩展点与边界

| 扩展点 | 能力与限制 | 证据 |
| --- | --- | --- |
| `views`（插件页面） | ≤50；`presentation`: `page`（应用内返回栏+内容区）/`panel`/`dialog`（桌面用独立附属窗口）；`skeleton` 可声明 `list`/`detail`/`grid`；资源由签名覆盖；页面加载于原生 WebView 容器，**不注入宿主 DOM/CSS**，插件无法访问宿主 JS/DOM/CSS | `SDK.md:94,172-178`；`src/features/plugins/embeddedView.ts`；`embeddedView.ts:181`；`embedded-view.css`；`src/features/plugins/workspace.ts:571` |
| 标准页（`renderer: standard`） | 宿主 React 组件渲染；组件白名单 23 个：`Stack, Grid, Text, Button, Input, Tabs, Skeleton, Artwork, TrackRow, TrackList, VideoPicker, Menu, Status, Divider, Surface, Notice, Badge, Icon, IconButton, Pressable, Dialog, DialogFooter`；组件需 manifest 显式声明；属性严格校验（`Dialog` 最多一个且只能根直系；`DialogFooter` 只允许 `Button`/`Stack` 且 ≥1 个 `Button`；插件不能设 `trusted`/`zIndex`/`portal`/样式/任意 ARIA；`Dialog` 永不标记宿主信任层） | `contract.mjs:613-636`；`docs/plugin-platform/PROTOCOLS.md`；`src/features/plugins/StandardView.tsx`；`standard.module.css` |
| 标准页样式 | `standard.module.css`（1275 行）无固定 hex/rgb、无 `backdrop-filter`，颜色全部走宿主变量（`--cyan/--muted/--coral/--line/--ink/--panel/--panel-raised/--base/--danger/--blue/--brand-accent/--on-accent/--material-panel/--playing-row-surface`），圆角走 `--radius-control`/`--radius-panel`；标准页自动随主题 13 色、字体与 panel 材质变化，但**无自定义样式入口** | `src/features/plugins/standard.module.css`（全文） |
| `commands` | ≤100；placements 仅 `commandPalette`/`player.toolbar`/`track.context`/`playlist.context`/`plugin.tools`；命令入口由宿主生成；上下文菜单入口由宿主生成选择句柄 | `contract.mjs:2120-2130`；`SDK.md:93,100` |
| `slots` | ≤50；placement 仅 `explore.cards`/`explore.rankings`；template 仅 `card`/`rankedList`；榜单支持 `tabLabel`（≤80 UTF-16）、`layout.maxColumns` 1/2、`initialVisibleRows`、`span` auto/full；采用主题一致的宿主控件 | `SDK.md:95,105-123` |
| 其他清单贡献 | `settings` ≤200、`providers` ≤50、`configuration`（SDK2）、`activationEvents` ≤4（`player.trackChanged`/`library.changed`/`accounts.connectionChanged`/`workspace.visibilityChanged`）、`deviceLayout` | `contract.mjs:2067-2140`；`SDK.md:96-98` |
| 宿主调用 | `host.getInfo`/`requestPermission`；`commands.bind/execute`；`views.open/close/handle/post/createArtwork/referenceArtwork/publishSlot`；`workspace.open/showActions/notify/prompt/updateProgress/getAppearance`；`notifications.send`；`window.create/update/setAlwaysOnTop/setClickThrough/setPosition/setTransparent/close`（`window.floating`，仅桌面，`area` 仅 `floating-lyrics`，update 约 200ms 限频）；`settings.read/update`；`diagnostics.log/readOwn` | `SDK.md:137-170` |
| 权限 | `views.open`、`views.contribute`、`workspace.notify`、`notifications.send`、`workspace.external`、`player.read/control/queue.write`、`catalog.search`、`library.read/write`、`metadata.read/write`、`lyrics.read/write` 等；`views.open` 需覆盖平台才能打开页面 | `packages/plugin-sdk/permissions.json`；`packages/plugin-sdk/webview.mjs:1-44` |
| WebView 版本下限 | `PLUGIN_VIEW_TARGETS`：macos safari15、windows chrome105、linux safari15、ios ios15、android chrome91、car chrome66、harmony chrome114 | `packages/plugin-sdk/webview.mjs`；`SDK.md` |
| 独立页外观 | `view.getContext()`/`workspace.getAppearance()` 返回 `{theme, mode, reducedMotion, variables}`，variables 仅 27 键；`view.on('appearanceChanged')` 推送；**页面脚本只把 13 个颜色变量注入页面 `:root` CSS**（且 `CSS.supports('color')` 校验），每页运行在隔离原生 WebView 中，CSP/导航/媒体/外链/新窗/下载均由宿主控制 | `packages/plugin-sdk/view.mjs`；`src/features/plugins/workspace.ts:58-62`；`src-tauri/src/plugin_runtime/page.js:87-100`；`docs/plugin-platform/ARCHITECTURE.md:40` |
| 独立页宿主能力 | 可 `view.request()` 调本插件逻辑、`resolveArtwork`/`releaseArtwork`、`createArtworkObserver`（页预算 8MiB、最多 96 张、3 in-flight、尺寸 thumbnail(512)/preview(640)、rootMargin 80px）、`savePosition({scrollTop,index,tab})`（0..100000000，宿主内存保留 60 秒）、`view.on` 监听事件；图片并发每页/每插件/全局 3/4/8，磁盘缓存 ≤64MiB 或 2048 项/10 分钟 | `packages/plugin-sdk/view.mjs`；`SDK.md:172-178` |
| 不能做 | 不能向宿主页面注入 CSS/JS、不能读宿主 DOM、不能访问宿主私有状态/播放器对象/封面地址（除经 `resolveArtwork`）、不能自定义宿主弹层/窗口 chrome/导航栏/状态栏、不能绕过 CSP/权限/签名；主题 JSON 无任意 CSS、网络、DOM、定位、层级、事件、时间轴 | `THEME_MATERIALS.md:158`；`ARCHITECTURE.md:40`；`M12.md:358-361` |

### 1.8 宿主信任 UI 与 `[data-host-trusted]`（含 portal）

- `TrustedSurface`（`src/shared/trustedSurface.ts:4`）在以下位置为 `true`：`CollectionDialog`（`src/shared/CollectionDialog.tsx:196`）、`AccountControl`（`src/features/account/AccountControl.tsx:160`）、`Contributions` 的扩展提示（`src/features/plugins/Contributions.tsx:412`）、`PluginAppearanceDisclosure`（`src/features/settings/PluginAppearanceDisclosure.tsx:33`）、`PluginRuntimeSetting`（`setting === 'safe-mode'`，`src/features/settings/PluginRuntimeSetting.tsx:58`）、`SettingsDisclosure` 继承（`src/features/settings/SettingsDisclosure.tsx:26`）。图标主题在 `TrustedSurface` 内失效（`src/shared/icons.tsx:172`）。
- `material-roles.css:160-231`：`[data-host-trusted]` 重置 `--trusted-*`、`--extension-*`，`--bm-surface-fill: var(--panel)`，`--bm-surface-shadow: none`，`--bm-row-fill: transparent`，`--bm-row-*/control-*` fill 用 `panel-raised`，`--bm-control-radius: var(--radius-control)`，`font-family: system-ui`，`color: var(--ink)`，`background: var(--panel)`；后代 `*` 强制 `system-ui`；只恢复 `.collection-primary`/`.plugin-primary` 为 `--trusted-action-text`/`--trusted-accent` 及 trusted 内 `.settings-card` 透明。安装/授权/登录/恢复主题/危险确认等安全 UI 因此永远宿主默认外观（`THEME_MATERIALS.md:158`）。
- **portal 弹层问题**：`Select.tsx:140-200`、`ActionMenu`、`CollectionDialog`、`QueueList`、`TrackActions`、`SleepTimer`、`LargeDialog`、`CommentsSurface`、`MobilePage` 等用 `createPortal` 挂到 `document.body`；`Frames.tsx` 的 `Popover`/`Dialog`/`Sheet` 带 `data-material-role=overlay`，但 `theme-material.css` 的 overlay 规则与部分组件规则限定 `.app-shell` 后代或依赖 `[data-theme-paint]` + 祖先材质层；`QueueList`/`TrackActions` 等未打角色属性。`--surface`/`--text` 在宿主 CSS 中**未定义**（仅 `contributions.css:14,22` 使用），导致插件扩展弹层在这些位置取不到背景/文字色。`material-roles.css` 中 `[data-host-trusted]` 的 portal 被强制回退。

### 1.9 原生 shell / 桌面 / iOS / Android 主题能力

- 桌面主窗 `decorations: false`（`src-tauri/tauri.conf.json:29`），标题栏是自绘 DOM（`src/styles/desktop-titlebar.css`），随 Web 主题变量变色；原生窗口背景 macOS 用 `NSColor.windowBackgroundColor`（`src-tauri/src/window_lifecycle.rs:153`）；迷你窗仅设置 `title_bar_style`（`src-tauri/src/mini_player.rs:76`）。
- 插件独立页（原生 WebView）：初始外观随打开参数传入（`src/features/plugins/workspace.ts:571`；`src-tauri/src/plugin_runtime/page.rs:829`），页面背景取 `appearance.variables['--background']`（iOS：`page.rs:317-330`，失败回退 `#071019`/`#f2f5fa`；Android/iOS 均以 `with_background_color`/`set_background_color` 应用，`page.rs:990,1568-1590`）；外观变化推送 `appearanceChanged`（`page.rs:1568-1572`）。
- 主应用 Android：主题只影响 WebView 内 DOM；无插件可用的状态栏/导航栏/系统暗色切换 API；常态停用实时模糊（`THEME_MATERIALS.md:162-163`）。iOS 同样只有 WebView 背景色，无原生标题栏/状态栏主题扩展点。插件 `window.floating` 仅桌面，且只把归一化歌词帧/主题/字幕状态交给宿主受管窗口（`SDK.md:154-160`），不是任意窗口主题化。
- 原生层没有给插件暴露任何“系统外壳主题”能力；Komi 风格若需要系统栏/原生 chrome 一致，只能依赖宿主后续新增契约。

### 1.10 作用域速查

| 作用域 | 覆盖内容 | 不覆盖 |
| --- | --- | --- |
| **全局** | 13 色 → 宿主基础变量；app 背景图+shade+取色；3 字体槽；5 图标 PNG 槽；152 语义图标槽（trusted 外）；material 角色（仅已标注 DOM 的组件）；`extension-theme.css`/`theme-material.css`/`material-roles.css` 中的选择器 | trusted 子树、未标注 `data-material-role` 的组件、portal 中缺角色的弹层、硬编码 radius/阴影/模糊/渐变、`visual-composition.css`/`visual-motion.css`、插件市场部分 UI |
| **播放页（M12）** | player/player-bar/compact-player/lyrics/immersive/mini-player/ mini-player-window/floating-lyrics/large-screen/dock 的布局替换、widgets、effects、presentation 规则 | 主壳/列表/设置/市场/标准页；背景图；animation/transition/text-transform/background-image/backdrop-filter；全局字体/颜色 token 仍来自主题 |
| **独立页（WebView）** | 插件自绘 UI；收到 27 个外观变量的 JS 对象（仅 13 色注入 CSS var）；`--background` 作为原生页面底色；`appearanceChanged` | 宿主样式/DOM；材质/背景图/图标/字体槽；窗口 chrome/系统栏；任意 CSS 注入宿主 |
| **trusted** | 宿主默认色/字体/图标/材质（安装、授权、登录、主题选择、安全模式等） | 所有插件主题/图标/材质覆盖 |

## 2. 硬编码与不可达边界（证据清单）

### 2.1 组件几何/材质硬编码（主题管不到）

- **头像/封面**：`.avatar` 34px 圆形（`theme.css`）；`.hero-cover-button` 150px/120px、圆角 15px、固定阴影、hover/ambient `blur(52px)`/56px（`theme.css`）；`.artwork` 空态渐变在 `theme.css:13-15` 固定 light 渐变 `#e3eef7/#eef3f9/#f7ebe8`。
- **行/菜单/开关**：`.playing-row` radius 10px；`.track-context-menu` radius 11px、按钮 6px；`.theme-toggle` 34px 50%；`.theme-options button` radius 8px；`.dock-heart` 32px（`theme.css:21,42,etc.`）。
- **队列/歌词/视频**：`.queue-drawer` 亮色固定 `rgba(255,255,255,.88)` + `blur(22px)`（`theme.css`）；`.lyrics-view` 亮色固定渐变；`.video-fullscreen` 覆盖 `--muted/--ink/--line`；`.video-startup #111e2b` 等硬编码（`theme.css`）。
- **基础控件（`global.css`）**：`.ui-btn` radius `var(--radius-control)`，但 `.ui-btn-primary` 只换 `--cyan` 颜色、不进 material `control` 角色（`material-roles.css:91-97`）；`.ui-btn-primary` hover `filter: brightness(1.1)`；`.search-field` radius 12px、focus-within 硬编码 `rgba(81,219,234,.45)`/`rgba(81,219,234,.06)`、placeholder `#60707d`（`global.css:208-211`）；`.primary-action` radius 10px、盒阴影 `rgba(255,115,88,.18)`、hover `translateY`（`global.css:225`）；`.queue-drawer` `color-mix(panel 88%, transparent)` + `blur(22px) saturate(1.25)`（`global.css:261`）。
- **`controls.css` 圆角统计**：`999px`×14、`8px`×5、`11px`×4、`10px`×2、`12px`×2、`7/6/5.5/20/18/13px` 各 1、`50%`×3——大量控件不读 `--radius-control`。移动端 `.mobile-page-primary` 固定 `border-radius:22px`（`mobile-pages.css:15`），`.playlist-create` 7px（`global.css:196`），`.dock-controls .play-toggle` 50% 与硬编码光晕（`global.css:275`）。
- **玻璃/圆角固定值**：手机底部 `dock-glass` 圆角固定 20px（`theme-material.css`）；`chrome.glass` 仅手机布局、上缘 20px 固定曲面位移（`THEME_MATERIALS.md:142-143`）。
- **插件 UI 自己的 CSS**：`contributions.css`（82 行）硬编码 `.extension-dialog` radius 18px、按钮 8px、`.extension-notice` 12px、`.plugin-permission-consent` radius 10px、footer 按钮 9px，且使用未定义的 `--surface`/`--text`（`contributions.css:14,20,22,44,71`）。`extensions-settings.css`/`plugin-settings.css` 插件市场/插件详情 UI 硬编码圆角 9/11/14/13/12/17/2px、`plugin-icon` 62px/17px 等（`extensions-settings.css:43-287`）。`embedded-view.css`（130 行）骨架屏圆角 16/8/5px、标题动画 190ms。
- **宿主视觉特效层（不可被 M12 覆盖）**：`visual-composition.css`（1573 行）与 `visual-motion.css`（401 行）大量硬编码 radius、`backdrop-filter: blur(var(--tt-blur, 0px))`、animation（如 `visual-composition.css:8,807,113,1523`；`visual-motion.css` 中 999px/16px/50% 等）。
- **主题切换动画**：`theme.css:49-113` 的 View Transition 光束使用固定青/白/珊瑚渐变与固定时长。
- **主题选择 UI 自身**：`PluginAppearanceDisclosure` 整块包在 `TrustedSurface` 内（`PluginAppearanceDisclosure.tsx:33-52`），按钮用 `ui-btn ui-btn-secondary`，所以主题选择器永远宿主默认字体/颜色；`extensions-settings.css` 的 `.plugin-appearance-options` 也固定圆角/背景。

### 2.2 material 角色/属性上限汇总（渲染期硬约束）

- 角色白名单 20 个（见 1.3），**不支持自定义角色/新材质目标**；状态仅 `fill`/`opacity`；`fill` ≤3 层、2–8 stops；`stroke`/`divider` ≤2px 且只能 `inside`；`radius` ≤32（row/control ≤16，chrome/canvas 忽略）；`shadow` ≤2 层、offset ±16、blur ≤32、非 inset alpha ≤0.45、inset ≤0.18、row/control 无阴影；`blur` 仅 chrome/overlay、chrome ≤20、overlay ≤32、background ≤64；`glass.rim` 0–1、`refraction` 仅 chrome；每模式 ≤256 单位；文档 ≤16KiB。
- 部分限制来自 `materials.mjs` 校验，部分来自 `material-render.mjs` 渲染封顶（alpha 0.45/0.18、radius 16/32、阴影省略、blur 白名单、Android 禁用），即使绕过 SDK 直接写 CSS 变量也无法突破（变量本身被钳制）。

### 2.3 背景/纸纹边界

- 只有 3 张单图（`app`/`player`/`lyrics`），**light/dark 共用**；无平铺 `repeat`、无 `position`/`size`/`blend-mode`/多图层；`backgrounds.app` 固定 `center/cover`（`extension-theme.css` `.app-shell`）。因此超宽屏会被裁切，Komi 的「程序化网格+半调网点」只能烘焙成一张 2048×2048 PNG（透明 PNG 约 64KB，报告 §4 已量化）。
- 无 `material.background` 时 `.app-shell` 叠默认 shade 0.82，纸纹可见度约 18%；一旦声明 `material.background`，`safeAlpha` 会以最坏像素 7:1 抬高 shade（Day 0.45→0.64、Night 0.5→0.68、Nord 0.5→0.82），并把混合后的表面加入 surfaces，导致全局 accent/text 偏移（实测 Day accent `#D8202A → #610E13`，报告 §4/§5）。
- `backdrop` 取色是 16×16 canvas 的 alpha 加权平均单色（`theme.ts:85-114`），只用于 `--extension-theme-app-color`/meta theme-color，不能做模糊图/逐像素背景。`--extension-theme-player-shade`（0.84）/`lyrics-shade`（0.88）是固定常数，不随 `material.shade`。
- `backgrounds` 槽位外的背景用途（hero ambient、queue drawer、comments panel、video、视觉特效）均硬编码，主题无法逐表面指定背景。

### 2.4 字体/排版边界

- 只有 3 槽：`ui`（全局 `--type-body`/`--type-control` 链）、`lyrics`、`mono`；每个槽单个 WOFF2 ≤512KiB；无字重/斜体、无 `unicode-range`/按脚本回退、无 display/heading 槽。
- 主题 JSON 没有字号、字重、行高、字距、`text-transform`、标题层级 token；`extensionAppearance` 只给 `--font-body`/`--font-control`/`--text-scale`（宿主用户设置）。全大写/字距/大字号只能通过 M12 presentation 在播放页局部实现（`letter-spacing`、`font-size`、`text-shadow` 在白名单；`text-transform` 不在）。
- `[data-host-trusted]` 强制 `system-ui`（`material-roles.css:224-226`），设置/授权/主题选择等区域永不使用插件字体。

### 2.5 布局/动效/交互边界

- M12 仅作用于 10 个播放相关表面（1.6），无法改主壳（`.rail`/`.topbar`/`.library-panel`/`.content-stage`）、设置页、插件市场、标准页、列表行、页面过渡。
- VISUAL 文档无动画属性进入 presentation 白名单（`animation`/`transition` 缺席）；通用视觉文档虽有 keyframes/transitions/gestures/states，但绑定到布局节点的 states/transitions 由插件布局控制，无法注入宿主组件；宿主 `visual-motion.css`/`visual-composition.css` 的既有动效不随插件变化。
- 主题没有 `--ease-*`/`--duration-*` 可写入口；`extensionAppearance` 仅暴露宿主 `--motion-feedback`（140ms）与 `--motion-panel`（180ms），`prefers-reduced-motion` 下二者为 0ms（`global.css:3-29,568`）。
- 状态样式：material 状态仅 `fill`/`opacity`；presentation 支持 `:hover`?（否，presentation 是静态 part 规则 + states/transitions 在 VISUAL 通用层，但白名单状态仅对布局节点/控件 `hovered/pressed/selected/disabled` 的 fill/opacity；`control.pressed` 只能换 fill/背景），无法表达 Komi 的按压缩放/硬阴影收拢/上浮。
- `presentation` 的 `surface.background` 只能用渐变/颜色，不能引用背景 PNG；`.presentation-boundary` `overflow:hidden` 裁切根外阴影。

### 2.6 主题选择 / 组合边界

- 全局单主题选择：`PluginThemeSetting.tsx:12-20` 仅列出已安装、`trusted`、`compatible`、未 `revoked` 插件的 `themes`；`PluginAppearanceDisclosure` 为 trusted 外观；选择即写偏好并派发事件，无预览、无按表面/窗口/时段的覆盖；`theme-options` 只为纯主题自动启用插件（`PluginThemeSetting.tsx:32-34`）。
- light/dark 两套配色但资源（fonts/icons/backgrounds）单套；`backgrounds.app/player/lyrics` 不能按 mode 换图。
- 没有“主题参数/派生变体”（如一个包内 5 个 accent × 2 纸色需写成 10 个主题条目，上限 25 个）。`contributes.themes` ≤25。

### 2.7 主题不可达清单（硬性不可行）

- 任意 CSS/JS 注入宿主；DOM/定位/层级/事件/时间轴；网络资源（字体/背景/图标只允许包内路径）；CSS `@import`/外链/字体远程加载。
- 主题更改宿主几何（固定栏/页面/贴屏保留宿主形状）、安全区、分段指示器、布局（`THEME_MATERIALS.md:110,112,155`）。
- 主题覆盖宿主全局布局/动画/组件结构/交互逻辑；标准页自定义样式；WebView 页读取宿主 DOM/CSS。
- 在 trusted 区域（安装、授权、登录、危险确认、主题选择、安全模式）显示主题色/字体/图标/材质。
- 主题的 `backgrounds` 任何平铺/混合/程序化生成；SVG 图标（仅矢量路径与 PNG 5 槽）。

## 3. 缺口 → 建议的最小宿主能力（优先级 / 实现面）

> 优先级：**P0** = 不补就明显不像/核心表达缺失；**P1** = 明显提升还原度；**P2** = 锦上添花。实现面：**主题契约** = `theme.mjs`/`materials.mjs`/`contract.mjs`+校验；**渲染器** = `theme.ts`/`material-render.mjs`/`layout*`；**宿主CSS** = `src/styles/*`、组件 CSS；**插件UI** = 插件页面/标准页/选择器/偏好；**原生Android** = `src-tauri`/原生容器（含 iOS/桌面）。

| # | 缺口（现状证据） | 最小 API/契约改动 | 优先级 | 实现面 |
| --- | --- | --- | --- | --- |
| G1 | 程序化纸纹/网点/速度线/星芒无表达入口；背景只能单张 PNG（§2.3） | 新增 `backgrounds.pattern`/`decorations`（受限生成：`repeating-linear-gradient`/`radial-gradient` 点阵、`mask`、可选 `tile`/`size`/`blend`），只允许包内 PNG + 受限梯度；模板不开放 URL/CSS 字符串 | P0（纸纹）/P1（速度线、星芒） | 主题契约+渲染器+宿主CSS |
| G2 | `.app-shell` 默认 shade 0.82，纸纹可见度仅 ~18%；`material.background.shade` 被 `safeAlpha` 抬到对比 7:1 并污染全局 accent（§2.3） | 背景层与文本对比解耦：`material.background` 增加 `veil`/`patternOpacity`（与 shade 分开，文本对比只按最终合成表面计算一次），或允许 `decorative` 背景层不加入 surfaces 色板；`shade` 默认提供 0.0–1.0 且不再强制 7:1（仅保证其上文本可读） | P0 | 主题契约+渲染器 |
| G3 | 背景只 3 槽、light/dark 共用、无 per-surface（§2.3） | `backgrounds` 扩为 per-mode（`light/dark` × `app/player/lyrics`）与 per-surface（`library`/`settings`/`player`/`queue` 等）；`material.background` 支持引用 surface 角色背景、支持 `repeat/repeat-x` 与 `position` | P1 | 主题契约+渲染器+宿主CSS |
| G4 | 主按钮/搜索框/分段/封面/头像/菜单/队列抽屉等硬编码 radius/背景/模糊（§2.1），material `control` 不含 `.ui-btn*`（`material-roles.css:91-97`） | 宿主 CSS 把上述组件改读 `--bm-*`/`--radius-control`/新 token；`material-roles.css` 让 `control` 覆盖 `.ui-btn/.ui-btn-primary/.ui-btn-secondary/.search-field/.segmented-tabs` 等；新增 `--bm-primary-*` 或让 accent 表面走 `control` 角色；消除固定 `blur(22px)`/`blur(52px)` 换成可覆盖变量 | P0 | 宿主CSS+渲染器 |
| G5 | material 上限过紧：stroke/divider ≤2、非 inset alpha ≤0.45、row/control 无阴影、radius ≤32/16、chrome/canvas 忽略 radius、shadow ±16（§2.2） | 放宽到漫画风格所需：`stroke/divider` width ≤4；新增 `shadow.alpha` 上限按角色可配（如 row/control 允许 ≤1、inset ≤1）；`row/control` 允许阴影（或 `shadow: 'compact'`）；`radius` 0–64 并允许 `chrome` 用 `radius: 'host' | number`；`shadow.offset` ±32 | P0 | 主题契约+渲染器 |
| G6 | 状态仅 fill/opacity，无法按压平移/悬停抬升/硬阴影收拢（§2.5） | `materialStates` 增加 `transform`（`translateY/scale` 受限范围）、`shadow`、`blur`；或新增 `motion.press = {translate, scale, shadow}` 契约并在 `material-render.mjs` 输出 `--bm-state-*`，宿主组件消费 | P1 | 主题契约+渲染器+宿主CSS |
| G7 | 无动效 token；插件无法控制时长/缓动/按压缩放；`extensionAppearance` 仅给 2 个 motion 变量（§1.4, §2.5） | 主题新增 `motion: {feedback, panel, pressScale, pressTranslate, easing}`（全部校验后映射到 `--motion-*`），并加入 `extensionAppearance` 与 WebView 注入；`prefers-reduced-motion` 仍强制 0/禁用 | P1 | 主题契约+渲染器+插件UI |
| G8 | 字体仅 3 槽、512KiB、无字重/脚本/display（§2.4） | 新增 `fonts.display`/`fonts.heading` 槽；`fonts` 支持每槽 `{src, weight, style, unicodeRange}` 数组（总数/总大小受限）；暴露 `--extension-theme-font-display`；校验器允许同一槽多个 WOFF2 分片 | P0（display 槽）/P1（多字重、unicodeRange） | 主题契约+渲染器+宿主CSS |
| G9 | 排版 token 缺失（大写/字距/行高/标题字号/字重）（§2.4） | 主题新增 `typography` 对象（`heading1..3`、`body`、`label`、`button` 的 `size/weight/letterSpacing/lineHeight/textTransform`），映射到 `--type-*` 并被宿主标题/按钮/卡片 CSS 消费；`text-transform` 只允许 `uppercase/none` | P1 | 主题契约+渲染器+宿主CSS |
| G10 | 全局 13 色 token 不足（缺 accent hover/soft/tint、surface 变体、shadow/overlay 专用色、纸色三级） | 扩充 token（向后兼容默认值）：`accentHover`、`accentSoft`、`surfaceAlt`、`surfaceSunken`、`onSurface`、`overlayScrim`；或把现有 `accentForeground`/`selection` 衍生变量写全并暴露到 `extensionAppearance` | P1 | 主题契约+渲染器+宿主CSS |
| G11 | portal 弹层主题失效：`--surface`/`--text` 未定义、`data-material-role` 缺失或祖先选择器限定、trusted 重置（§1.8, §2.1） | 统一 portal 主题作用域：给宿主所有 portal 弹层加 `data-material-role` 与 `data-theme-scope`；material 选择器不限定 `.app-shell` 祖先；为 `--surface`/`--text` 等旧变量提供别名；trusted 嵌套规则按实际安全 UI 收窄（仅保留安装/授权/登录/确认弹层） | P0 | 宿主CSS+渲染器+插件UI |
| G12 | M12 只覆盖 10 个播放表面，不能改主壳/列表/设置/市场（§1.6） | 扩展 `VISUAL.buildings`/`VISUAL_SURFACE_LAYOUT_CANDIDATES` 与内置基底：`app.shell`/`library`/`settings`/`explore` 等，或新增全局 `slots`（header/sidebar/row/card）声明式插槽；派生布局允许 `minAppVersion` 策略与平台回退 | P0（全局布局）/P1（局部 slot） | 主题契约+渲染器+插件UI |
| G13 | presentation 能力不足：无 `animation/transition/text-transform/background-image/backdrop-filter/translate`、值字符集过严、surface 背景仅纯色/渐变、根阴影被裁切（§1.6, §2.5） | `VISUAL.presentation.properties` 增补（`animation`/`transition` 限定 `keyframes` 引用与时长上限、`text-transform`、`background-image` 仅 `url(包内资源)` 或受限渐变、`backdrop-filter` 仅白名单函数、`border-*` 全边、`translate`）；值字符集/长度可配置；`.presentation-boundary` 允许 `overflow: visible` 或提供不裁切模式 | P1 | 主题契约+渲染器 |
| G14 | 装饰层/速度线/粒子/星芒无通用挂点；effects 只随播放表面/预览（§1.6） | 新增 `decorations` 文档/角色（match role/surface/region，canvas/CSS 受限）或让 `effects` 支持对 `background`/`surface` 角色在任意页面挂载；提供内置声明式装饰（halftone/grid/speed-lines/sparkle）按主题 token 取色 | P1（装饰）/P2（粒子） | 主题契约+渲染器+宿主CSS |
| G15 | 标准页/插件页拿不到完整外观：WebView 只注入 13 个颜色变量、无背景/图标/字体/材质；标准页组件样式固定 | `appearance.variables` 增加 material 角色 token（只读 `--bm-*` 汇总）、背景/图标/字体只读 URL 或 `var()` 名称、motion/typography；页面初始化脚本注入全部安全变量（不仅是颜色）并加 `color-scheme`；标准页允许受限 `appearance`/`variant` 属性（如 `density`/`radius`/`tone`），不开放 raw CSS | P1 | 主题契约+渲染器+原生Android+插件UI |
| G16 | 独立页/窗口 chrome 不可定制（返回栏、标题、安全区、页面背景只有 --background）（§1.9） | `views` 增加 `chrome` 声明（`hiddenTitle`/`titleStyle`/`background`/`safeArea`），宿主校验后控制原生容器；`getAppearance` 返回页面背景色/P3 色；原生侧在 `plugin_runtime/page.rs` 消费 | P1（若 Komi 需要自定义顶栏）/P2 | 原生Android+主题契约+插件UI |
| G17 | 系统外壳/状态栏/导航栏/原生标题栏不受主题影响（§1.9） | 宿主新增 `systemChrome` 主题段（statusBar 图标明暗/背景、navigationBar、桌面窗口底色）或由宿主把 `--extension-theme-app-color`/`--base` 派生给 Android/iOS/桌面原生层；仅对插件主题允许的既有安全 UI 生效 | P2 | 原生Android+主题契约 |
| G18 | 图标 PNG 槽仅 5、无法按状态/上下文换图；无插画/占位图能力（§1.5） | `icons` PNG 槽扩展（或允许 `vector-v1` 新增 `active`/`hover` 变体与更多语义槽）；新增 `illustrations` 资源槽（PNG/WebP，按 `empty-state` 等语义）受同尺寸/总大小限制 | P2 | 主题契约+渲染器+插件UI |
| G19 | 主题全局单一、无预览/参数化变体、选择器被 trusted 包裹（§2.6） | 支持 `themes[].params`（如 accent 枚举）派生主题条目并计入上限；`PluginAppearanceDisclosure` 可选「使用主题字体/配色预览缩略图」但仍不让主题作用于安装/授权确认；支持按 surface/窗口的覆盖（`themeOverrides`） | P2 | 主题契约+插件UI |
| G20 | 主题不暴露 `accent` 衍生变量与 shadow/radius 细节，导致扩展自身 UI（contributions.css 等）只能硬编码 | 将 `--extension-theme-*` 变量补全并文档化（`--extension-accent-tint/hover/soft`、`--extension-theme-shadow-*`、`--extension-theme-radius-*`、`--extension-theme-overlay-*`），同时把 `--surface`/`--text` 别名并入全局；插件 UI 改用这些变量 | P1 | 主题契约+宿主CSS |

### 3.1 可能被忽略的可主题化挂点（现有但未文档化的钩子）

- `data-visual-role` / `data-visual-key` 已打在宿主很多 DOM 上（列表标题/容器/封面：`src/app/App.tsx:1597,1695,1724`；`src/shared/Artwork.tsx:57`；`src/features/collections/*`；`src/features/library/LibraryEntry.tsx:52,79`；`VideoResultRow.tsx:56,69`），是 effects/widgets 的匹配锚点；若扩展到非播放表面，可作为通用装饰挂点。
- 宿主 CSS 中已有可覆盖变量：`--playlist-toolbar-radius`/`--playlist-toolbar-shadow`（`material-roles.css:246` 等）、`--tt-blur`（`visual-composition.css:8,807`）、`--ui-button-surface`/`--ui-button-border`/`--ui-button-ink`（`global.css:129-152`）、`--large-target`/`--plugin-target`、`--plugin-accent-dark`（`global.css:107`）、`--playing-row-surface`/`--playing-mark-surface`、`--on-accent`、`--brand-accent`、`--extension-accent-*`。其中一部分未被主题契约覆盖，可由宿主开放为 token。
- `extension-theme.css` 已用 `:root[data-extension-theme-backgrounds~='player']` 等属性选择器，证明属性开关模式可复用：新增角色/状态时照此加 `data-theme-*` 标记即可。
- `material.background.source: 'nowPlaying'` 让宿主读取封面绘制背景（插件拿不到封面地址），是唯一「宿主代绘」资源入口；类似机制可扩展到用户壁纸/动态封面（只传能力标记，不传数据）。
- `src-tauri/src/plugin_runtime/page.js:87-100` 的颜色注入与 `page.rs:317-330` 的背景色解析都是小改动点：扩展注入键列表即可让插件页获得更多外观变量。

### 3.2 优先级排序（给报告的落地建议）

1. **P0（复刻识别度核心）**：G1 纸纹/装饰、G2 背景 shade/对比解耦、G4 组件接入主题与去硬编码、G5 材质上限放宽（阴影/描边/圆角）、G8 display 字体槽、G11 portal 主题作用域、G12 全局布局/插槽。
2. **P1（明显提升）**：G3 per-mode/per-surface 背景、G6 状态变换、G7 动效 token、G9 排版 token、G10 更多颜色 token、G13 presentation 增补、G14 通用装饰、G15 插件页完整外观、G16 页面 chrome、G20 补全扩展变量。
3. **P2（可选）**：G17 系统外壳、G18 图标/插画扩展、G19 主题变体/预览。

### 3.3 验证与未覆盖项

- 本次为静态源码/文档核查；未在 0.6.3 实机或多端（Android/car/iOS/桌面）逐项运行验证。
- 未展开：`src/features/settings/extensions-settings.css` 全文、`large-screen`/`car` 风格的完整主题覆盖、`docs/plugin-platform/PACKAGE.md` 中包归档限额（仅引用报告 §11.3 的 16MiB/64MiB/2048 文件/清单 64KiB）、插件市场服务端组件的独立样式。
- 已核实的硬数字均来自本清单引用的源码行；若行号随上游变动，以符号/字符串（如 `materialRoles`、`THEME_LIMITS`、`VISUAL_SURFACE_LAYOUT_CANDIDATES`、`data-material-role`、`data-host-trusted`）检索为准。
