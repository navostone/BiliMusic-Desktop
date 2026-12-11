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

- 顶栏：`rgba(255,255,255,.18)` + `blur(6px)`，高度 = 64px + 26px 额外留白 + 安全区，`.stage-scroll` 反向补偿。
- 卡片类（hero / 列表行 / 设置组 / 插件列表 / 统计页）：`rgba(255,255,255,.45~.5)` + `blur(12~24px)`，圆角 16–26px。
- 播放坞与底部导航：不再各自上色，统一由 `.app-shell::after` 的 130px 玻璃条承担，内容区下移补偿。
- 弹层：面板 `rgba(255,255,255,.5)` + `blur(30px)`，遮罩 `rgba(3,12,20,.22)` + `blur(10px)`。
- 暗色：面板换 `rgba(16,23,30,.74)` 一档、强调色取自主题 accent。

## 已知限制

- CSS 里有大量 `!important`：这是从注入实验固化下来的覆盖层，优先级靠它压过 `mobile.css`；
  后续若把组件样式收敛进组件本身，应逐块删掉对应规则，而不是继续加。
- `backdrop-filter` 在低端 Android WebView 上开销明显（大块模糊 + 频繁重绘），
  目前只在移动端、且只在开关打开时启用；若出现掉帧，先调小 `.app-shell::after` 与弹层的模糊半径。
- 图层是 `position:fixed` + 负 `z-index`，依赖 `html/body/.app-shell` 背景透明；
  任何新增的整页不透明背景都会把它盖住。
- 桌面端未开放开关（样式已就绪，但桌面布局的卡片层级不同，需要单独验收）。
