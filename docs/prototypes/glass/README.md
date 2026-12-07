# 安卓端玻璃主题：参考实现（原型）

> 这是一份**参考实现**，用来讨论材质（#101）与界面契约（#103）的方向，**不是可合并的补丁**。
> 代码来自真机注入实验后固化的实验包，`!important` 是当初通过 DevTools 注入留下的痕迹。

## 预览

真机 vivo V2618A（1440×3200，WebView 158），浅色默认主题：

![此刻](https://raw.githubusercontent.com/navostone/BiliMusic-Desktop/preview-assets/glass-home.jpg)
![音乐库](https://raw.githubusercontent.com/navostone/BiliMusic-Desktop/preview-assets/glass-library.jpg)
![我的](https://raw.githubusercontent.com/navostone/BiliMusic-Desktop/preview-assets/glass-settings.jpg)

（图中账号信息已打码。）深色主题也有一套：顶栏、卡片、播放条都换成深色玻璃，强调色保持不变。

## 怎么跑起来

- 入口：给 `html` 加 `data-glass="1"`；`glass-runtime.ts` 会跟随 `.player-dock img` 的封面创建两层背景
  `#glass-backdrop`（fixed，`blur(48px) saturate(1.4)`，从封面取色）与 `#glass-veil`（白纱渐变）
- 关闭：`localStorage.setItem('bilimusic-glass-preview', 'off')` 后重启
- 依赖：只用 `backdrop-filter`、`rgba()`、`calc()`。没有 `color-mix()` —— 半透明色按 `--panel`/`--base`/`--ink` 在运行时算成 `rgba()`，符合普通 Android 包 WebView 91 与车机 Chrome 66 的约束

## 三档降级（判定建议放在宿主，不放在 CSS）

| 档 | 条件 | 表现 |
| --- | --- | --- |
| tier1 | 支持 `backdrop-filter`、无 `prefers-reduced-transparency: reduce`、`data-layout="mobile"` | 顶栏与固定底栏 `blur(6px)`、弹层 `blur(30px)` 真毛玻璃；卡片只半透明不模糊 |
| tier2 | 不支持 blur | 同样的半透明白，顶栏改渐变，用颜色层次撑住观感 |
| tier3 | 减少透明度偏好 / 其他 | 全不透明，回到 `--base`/`--panel` |

两条实测结论支撑「判定放宿主」：

1. 固定栏带 `backdrop-filter` 时，滚动内容会被夹在玻璃与文字之间，或在栏下缘被硬切断（WebView 158 与 Chrome 91 表现一致）；去掉 blur 立刻恢复正常。这个 `CSS.supports()` 探测不出来。
2. `prefers-reduced-transparency` 只有部分 WebView 支持，需要在原生或早期脚本里兜底。

## 真机帧时间（同一页、同 4 次滑动，dumpsys gfxinfo）

| 方案 | p50 | p90 | p95 | janky |
| --- | --- | --- | --- | --- |
| 基线（无玻璃） | 6ms | 7ms | 8ms | 0.38% |
| 仅固定 chrome 模糊 | 8ms | 10ms | 11ms | 0.36% |
| 全卡片也模糊 | 6–7ms | 7–19ms | 8–22ms | 最高 14.9% |

结论：模糊只作用于固定 chrome（顶栏、底栏、弹层）；长列表卡片不模糊，只给半透明底色。

## 反向映射：这段原型应该说给哪一层（#103 的素材）

| 原型里的写法 | 现在的状况 | 正式实现应落在 |
| --- | --- | --- |
| `.topbar` 高度/内边距覆写 | `src/styles/global.css:176`（74px）与 `src/styles/mobile.css:19`（64px）两套 | L1 布局层单一定义，页面不再覆写 |
| `--glass-bar-h` / `--glass-extra` | 没有对应令牌 | L0 令牌（control-h / space） |
| 31 处 `rgba(255,255,255,…)` | 主题里没有「材质」槽位 | L0/L2 材质 slot，按主题预计算 rgba |
| 88 处 `!important` | 组件自身选择器优先级不够 | L2 组件契约：背景与边框只由组件自己声明 |
| 17 个弹层 class 的 `:is()` 列表 | 没有统一的弹层面板组件 | L2 弹层契约 |
| `.rail` 与 `.player-dock` 各自成层、接缝可见 | 两块独立的 `backdrop-filter` 元素，各自采样裁边 | L1 固定栏结构：底部只留一层玻璃 |
| `--glass-safe-top` 直接取 `--native-safe-top` | 安全区有 8 个入口 | L3 统一 `--app-safe-top` |

这份映射正是 #103 里 P3/P5 想做的事：原型越接近「只调令牌」，说明令牌越够用。

## 已知限制

- 只在 vivo V2618A + WebView 158 上验证；车机 Chrome 66 未跑，`npm run check:css-compat` 也没过（原型没进产品构建）
- 结构与材质混在一起：原型改了顶栏高度、`.stage-scroll` 的内边距、底栏层级，这些在正式实现里属于布局层，不该由主题决定
- 实验里显式忽略了状态栏安全区（去掉 `--native-safe-top` 的 38px 以便观察整屏玻璃），正式实现必须保留
- 弹层的 `blur(30px)` 没有在中低端机上测过

## 下一步

- 只想先合材质的最小版本：#101 里的 `material`（半透明 + 模糊半径）只作用于固定 chrome，卡片保持半透明不模糊
- 想让主题本身能表达这套观感：#103 的 L0 材质令牌 + L2 组件契约先行
- 需要可安装的演示：可以按主题插件格式再打一份，但插件主题 CSS 能否改布局需要先确认
