# 玻璃质感（实验外观）

把当前播放封面模糊成整页背景，顶栏、卡片、列表行、播放栏与弹层改成半透明玻璃。
默认关闭，开关在 **设置 → 外观 → 玻璃质感（实验）**，只对移动端开放。

## 组成

| 文件 | 职责 |
| --- | --- |
| `src/domain/glass.ts` | 存储键 `bilimusic-glass`（旧键 `bilimusic-glass-preview` 兼容读取）与取值解析 |
| `src/services/glassAppearance.ts` | 开关状态（zustand `useGlassStore`）、插入/移除两个固定图层、跟随封面与明暗重绘；`installGlassAppearance()` 在 `main.tsx` 里仅移动端安装 |
| `src/features/settings/GlassAppearanceSettings.tsx` | 设置页开关（`role="switch"`），与其它设置卡片同款样式 |
| `src/styles/glass-preview.css` | 所有 `html[data-glass="1"]` 规则，含 `[data-theme="dark"]` 暗色玻璃 |

## 运行时结构

- `document.documentElement.dataset.glass = '1'` 时生效；关闭时直接删除属性并移除图层。
- `#glass-backdrop`：`position:fixed; inset:-8%; z-index:-2`，背景图 = `.player-dock img` 的
  `currentSrc`，`blur(48px) saturate(1.4) brightness(1.04)` + `scale(1.12)`（避免模糊边缘露白）。
- `#glass-veil`：`z-index:-1` 的纱层，浅色是白色 70%→46%→64% 渐变，深色是 `rgba(6,11,16,…)` 渐变，
  由 `data-theme` 决定；暗色下封面再压 `brightness(.62)`。
- 封面变化靠 `MutationObserver` 监听 `img[src]` 与根节点 `data-theme`，另有 2s 轮询兜底
  （`currentSrc` 变化不一定触发属性变更），只在开关打开时工作。

## 视觉规则

样式表按「令牌 + 组件规则 + 深色专属修饰」三层组织，浅色是令牌默认值，深色只覆写令牌，
所以新增一个玻璃组件时不用再写一份深色镜像。

- 镀铬（`--glass-chrome`）：顶栏与底栏玻璃条，浅色 `rgba(255,255,255,.18)` + `blur(6px)`，
  深色 `rgba(10,16,22,.42)`；顶栏高度 = 64px + 26px 额外留白 + 安全区，`.stage-scroll` 反向补偿。
  两条镀铬都带竖向渐变：顶栏自上而下 `--glass-chrome-deep`（浅 40% / 深 62%）→ `--glass-chrome`，
  底栏反向，越贴近屏幕底边越实；
  底栏那条纱是 `.app-shell::after`，作为网格项跨 `grid-row:2/-1`（播放栏行 + 底栏行），
  **高度由布局决定，不写死像素**，换机型/安全区变化都对得齐；上沿用 20px 的 `mask-image` 渐隐，
  否则会在播放栏顶边出现一条全宽硬边（navo75 的 130px 写死版本就踩过这个坑）。
- 面板（`--glass-panel` / `-strong` / `-weak` / `-soft` / `-lift`）：卡片、列表行、设置组、插件列表、
  统计页按层级取不同透明度（浅色 .22 / .45 / .5 / .55，深色自动换成 `.46` / `.5` / 白 6% / 16%）。
- 控件（`--glass-control`）：按钮、输入框、开关、复选框；浅色白 45%，深色白 8%。
- 线条（`--glass-line` / `-soft` / `-strong`）：浅色白 40–60%，深色白 10–14%。
- 弹层：面板 `--glass-overlay` + `blur(30px)`，遮罩 `--glass-scrim` + `blur(10px)`；
  菜单另有 `--glass-menu`（深色 `rgba(18,26,34,.86)`）与 `--glass-popover`。
- 整页浮层纱层（`--glass-page-scrim`）：统计页、元数据页是叠在上一层页面之上的整页浮层，
  必须用不透明纱层（浅色 `rgba(255,255,255,.3)`、深色 `rgba(8,14,20,.55)`），不能用面板令牌。
- 深色专属只剩三件事：封面 `brightness(.62)`、纱层渐变、阴影/内描边；其余全由令牌切换。

## 已知限制

- 仍保留 `!important`：覆盖层要压过 `mobile.css`，本轮只做了结构收敛（291 → 215 处、
  规则行 160 → 88 行），并未消除它；后续应把组件样式收敛进组件本身，再逐块删规则。
- 深色规则现在由令牌自动镜像，但「非透明度」差异（阴影、渐变、滤镜）仍需单独写；
  新增组件时先看能否复用令牌，只有当确实需要新透明度时才加令牌。
- `backdrop-filter` 在低端 Android WebView 上开销明显（大块模糊 + 频繁重绘），
  目前只在移动端、且只在开关打开时启用；若出现掉帧，先调小 `.app-shell::after` 与弹层的模糊半径。
- 图层是 `position:fixed` + 负 `z-index`，依赖 `html/body/.app-shell` 背景透明；
  任何新增的整页不透明背景都会把它盖住。
- 整页浮层（统计、元数据等）只能用 `--glass-page-scrim` 这类不透明纱层。曾把这两页误映射到
  半透明的 `--glass-panel-soft`，深色下底层页面与模糊封面透上来，统计页发亮、灰字对比度掉到 2.0:1。
- 开关的启动恢复依赖 `main.tsx` 在模块加载时调用 `installGlassAppearance()`。生产构建里
  `import.meta.hot` 是 `undefined`，不能把该调用写进 `import.meta.hot?.dispose(...)` 的参数，
  否则整句短路、升级后开关会显示为关闭。
- 桌面端未开放开关（样式已就绪，但桌面布局的卡片层级不同，需要单独验收）。
