# Komi Store · Manga Personality 完整复刻所需视觉/交互能力清单（证据清单）

> 调研对象：`Komi Store 源码`（Apache-2.0，Kotlin Multiplatform + Compose）。所有路径相对仓库根目录。
> 标注约定：【全局】随 Personality 主题/外壳全应用生效；【局部】仅特定组件或页面；【程序化】纯 Compose Canvas/Modifier 绘制（无位图资源）；【运行时/手势】依赖按压/悬停/焦点/滚动/状态进度等运行时输入。
> Manga 为 Compose 端的第二套完整皮肤：几乎所有组件在代码中都有 `if (isManga) ... else ...` 分支（"Manga vs Classic"），而非 Material 主题参数可覆盖的换肤。

---

## 1. 色板与主题变体（纸色 × 强调色、Day/Night/Nord）

| 证据 | 说明 | 标注 |
|---|---|---|
| `core/presentation/.../personality/model/PersonalityColors.kt` | 颜色契约：primary/onPrimary/primaryContainer/onPrimaryContainer/background/onBackground/surface/onSurface/surfaceVariant/onSurfaceVariant/surfaceContainer/surfaceContainerHigh/outline/outlineVariant/divider/error/onError/shadow/scrim/screentoneOpacity/gridOpacity；派生 primaryTint α.12、onPrimaryTint α.20、errorTint α.12、pressOverlay(onSurface α.10)、disabledContent α.38、disabledContainer α.12、scrimOverlay α.5、isDark=luminance<0.5 | 【全局】 |
| `core/presentation/.../personality/manga/MangaPaper.kt` + `MangaColors.kt` | 纸色枚举 DAY/NIGHT/NORD，各带完整 token 表：DAY page `#F1EADC` panel `#FAF5EA` well `#E7DEC9` ink `#1B150D` muted `#695F50` shadow `#1B150D` error `#B3261E` onError `#FFF`；NIGHT page `#0C0A07` panel `#16120C` well `#211B12` ink `#F0E9DA` muted `#968B77` shadow `#000` error `#FF6B5E` onError `#1B150D`；NORD page `#2E3440` panel `#3B4252` well `#434C5E` ink `#ECEFF4` muted `#9AA5BD` shadow `#20242E` error `#E5818A` onError `#20242E`。半调/网格透明度：DAY .16/.05、NIGHT .20/.06、NORD .16/.05。映射：primaryContainer=primary、onPrimaryContainer=onPrimary、surfaceVariant=well、outline=ink、outlineVariant=muted、divider=ink α.4、scrim=shadow | 【全局】 |
| `core/presentation/.../personality/manga/MangaAccent.kt` + `MangaAccentSwatch.kt` | 强调色枚举 MONO/CRIMSON/COBALT/SUN/FROST；MONO 无独立色（用 ink/page，靠 onPrimary=page 反转），CRIMSON `#D8202A`/`#FFF`，COBALT `#1F4ED8`/`#FFF`，SUN `#F5A300`/`#1B150D`，FROST `#88C0D0`/`#2E3440` | 【全局】 |
| `core/presentation/.../personality/AccentMapping.kt` + `MangaPaperMapping.kt` | 跨 personality 持久化映射：`AccentId.WALLPAPER`→CRIMSON；PaperId DAY/NIGHT/NORD 互映 | 【全局】 |
| `core/presentation/.../personality/Personality.kt` | `sealed interface Personality`：colors/type/shape/shadow/motion/decor（默认 None）；`usesDecor` 属性 | 【全局】 |
| `core/presentation/.../personality/MangaPersonality.kt` | `@Immutable data class MangaPersonality(...): Personality`，独立开关 headlineMarker、screentone=true、speedLines=true、starburst=true、inkedIcons=true、panelTilt=false；`decor=MangaKicker`；工厂 `mangaPersonality(paper=DAY, accent=CRIMSON, motion=SUBTLE, headlineMarker=Stamp)` | 【全局】 |
| `core/presentation/.../personality/utils/PersonalityThemeProvider.kt` | `PersonalityTheme(personality, languageTag, content)` 注入 LocalPersonality/LocalStatusColors/LocalContentColor；Manga 走 `MaterialTheme`（Classic 走 MaterialExpressiveTheme）；`toMaterialColorScheme` 把纸墨映射到 M3 scheme（secondary=primary 等）；`toMaterialTypography` 把 display/headline/title 映射进 M3 且 Manga 的 materialHeading 改用 body 字体+Bold+字距 0 | 【全局】 |
| `core/presentation/.../personality/utils/KomiSeededTheme.kt` | 仅 Classic 且 primary chroma<4 时按 seed 重建色；Manga 始终保留纸墨，不参与动态取色 | 【全局】 |
| `composeApp/.../Main.kt`（约 110–140 行）+ `app/MainState.kt` + `app/MainViewModel.kt`（约 110–118 行） | 默认 personality=MANGA、accent=CRIMSON、mangaPaper=DAY；`MainViewModel` 组合 tweaksRepository 的 getPersonality/getAccentId/getMangaPaper/getAppLanguage；Main 把 Manga 映射为 `mangaPersonality(paper=..., accent=...)` 交给 PersonalityTheme。`resolvedDarkTheme` 只服务 Classic/AMOLED，Manga 纸张色**不跟随系统深浅色** | 【全局】 |
| `feature/tweaks/.../presentation/components/sections/AppearanceSectionContent.kt` + `components/appearance/` | 外观页：Manga 显示 Paper 分段（Day/Night/Nord，KomiSegmented Sm）替代 Light/Dark/System，且隐藏 AMOLED 开关；PersonalityTile 双预览卡（Manga 用 `gridPaper(onSurface, gridOpacity+.02, cell=14dp)` 高 96dp + 硬阴影硬边卡片 + "ドン" rotate(-6f)）；AppearanceHeadline 的 AccentRow 色板 40dp：Manga 方角、选中 hardShadow(3,3)+2.5dp outline，MONO 用 onSurface/surface 硬分半 linearGradient；Manga 无 WALLPAPER 项，顺序 CRIMSON,COBALT,SUN,FROST,MONO（Classic 圆形色板） | 【局部（设置页）】 |
| `core/domain/.../appearance/`（MangaPaperId/AccentId/PersonalityType）与 `TweaksRepositoryImpl` | 三个轴独立持久化：personality / accent / paper（+motion 等）；宿主需要同等的独立持久化与组合矩阵 | 【全局】 |

---

## 2. 程序化装饰（纸纹/网格/半调网点/速度线/星芒/Stamp…）

全部为 Compose 程序化绘制，无任何位图装饰资源。文件位于 `core/presentation/src/commonMain/kotlin/zed/rainxch/core/presentation/personality/manga/decoration/`：

| 文件 | 参数与机制 | 使用位置 / 标注 |
|---|---|---|
| `InkModifiers.kt` | `dotTileBrush`：把点阵烘焙成边长为 `spacing.roundToInt()` 的小 ImageBitmap，作 ImageShader(Repeated) 平铺；`hardShadow(offset,color,shape)`：drawBehind 平移 `drawOutline` 画实心偏移轮廓（零模糊）；`hardShadow(color,shape,offset lambda)`：drawWithCache 版本；`screentone(color,opacity,dotRadius=1.1f,spacing=5f)`：内容**之上** drawRect 叠加；`speedLines(color,spokes=120,opacity=.12f,strokeWidth=1.2f)`：从中心放射 120 条；`screentoneCorner(color,opacity,boost=1f,regionWidth=120.dp,regionHeight=90.dp,dotRadius=1.1f,spacing=5f)`：右上角点阵，径向渐隐 maskRadius=对角线*.7，画在内容**之后**；`halftoneOverlay(color,opacity,spacing=4.dp,dotRadius=1.1.dp)`：点阵 Multiply 混合叠加在内容**之上**；`screentoneFill(color,opacity,dotRadius=1f,spacing=6f)`：整面点阵，画在内容后 | 【程序化】【全局基础设施】；被 Scaffold/Surface/卡片/文本/头像广泛使用 |
| `InkPress.kt` | `Modifier.inkPress(pressProgress,hoverProgress,shadow,shadowColor,shape,pressInset=1.dp,hoverLift=2.dp,hoverGrow=3.dp)`：按压时**面位移到 (shadow - pressInset, ≥1.dp) 同时阴影收缩为 0**（"贴纸压下"物理）；桌面 hover 时面上浮 hoverLift、阴影增至 hoverGrow；按钮 pressInset=1/hoverLift=2，表面 pressInset=2/hoverLift=3；进度值在 layout/draw 阶段读取以避免重组 | 【程序化】【运行时/手势】全局交互骨架 |
| `InkFocusRing.kt` | `inkFocusRing(focused lambda, color, width=3.dp, gap=3.dp)`：宽 3dp、外扩 3dp 的矩形描边；drawWithCache 中读焦点；配合 indication=null 取代 ripple | 【程序化】【运行时/手势】所有可点击 Manga 组件 |
| `GridPaper.kt` | `gridPaper(color,opacity,cell=26.dp)`：1dp 线方格纸背景（drawBehind），opacity 用 paper.gridOpacity（.05/.06） | 【程序化】【全局】KomiScaffold 默认 `grid=true` 整屏铺网格 |
| `StarburstShape.kt` | `StarburstShape(spikes=12, innerRatio=0.66f)`：外/内顶点交替、从 -π/2 起始、半径取 min(cx,cy) 的星芒轮廓 Shape | 【程序化】卡片 Trending 徽章 |
| `SpeedLineWash.kt` | `speedLineWash(color, alpha=.16f, spokes=56)`：以 (width-46dp, 4dp) 为圆心、reach=130dp、线宽 1.1f、线性渐变到透明的速度线 wash，drawBehind | 【程序化】TopBar 背景 |

其他装饰性 Shape/Mark：
- `components/shapes/MorphShape.kt`（MaterialShapes Morph.toPath(progress)）与 `SpeechBubbleShape.kt`（圆角 18dp + 顶部三角尾 tailStart=18dp/tailWidth=16dp/tailHeight=10dp，RTL 翻转）属通用形状工具。
- `components/text/KomiHeadline.kt`：Manga 按 `headlineMarker` 绘制标题前装饰——Stamp：12×22dp 倾斜 30% 的平行四边形（填 primary + 2dp outline 描边），后接 10dp 间距；SpeedLines：24×24dp Canvas 画 4 条 3dp 粗右斜线；None 直接文本。
- `feature/tweaks/.../shell/SettingsSectionHead.kt`：SkewedStamp GenericShape 斜切 21% 高度（`k=size.height*0.21`）+ 10dp 间距排列日语 kicker。
- `feature/tweaks/.../Shell/TweaksKicker.kt`：`TweaksDecorSlot` 17 个槽位，Manga 返回硬编码日语字面量（Settings "設定 · SETTINGS"、SettingsNavTitle "設定"、Footer "― 設定 · komi store ―"、LookAndFeel "外観"、Personality "個性"、Accent "色"、Connectivity "接続"、InstallsUpdates "導入"、PrivacyData "個人情報"、App "アプリ"、Diagnostics "診断"、Mirror "ミラー"、MirrorOfficial "公式"、MirrorCommunity "有志"、Hidden "非表示"、Skipped "スキップ"、Tokens "トークン"）；`usesDecor` 在 DesktopSidebar.kt:238/311、FeedRoot.kt:115、DiscoveryFeed.kt:283 等处分支 | 【程序化】【局部/全局混合】
- 卡片级装饰：`components/cards/KomiRepoCard.kt` 的 RankStamp（52dp 圆形 primary + 2.5dp outline + 内 1.5dp onPrimary α.55 圆环，rotate(-8f)，"NO." Overline + Numeral 两位排名）、BurstBadge（58dp StarburstShape(12) primary + 2dp outline，文本 Stamp rotate(-6f)）、NewReleaseStamp（≤7 天新发布，rotate(2f) primary + 2dp outline + Overline）。
- 纸纹/星芒/速度线/面板倾斜的独立开关：MangaPersonality 的 `screentone`、`speedLines`、`starburst`、`inkedIcons`、`panelTilt`（默认 false）——需确认各组件是否读取这些开关（当前多数组件直接用 decoration；`panelTilt` 默认关）。

---

## 3. 形状 / 墨线 / 硬阴影 / 按压位移（Ink 修饰）

| 证据 | 内容 | 标注 |
|---|---|---|
| `core/presentation/.../personality/model/PersonalityShape.kt` + `manga/MangaShape.kt` | `borderPanel=3.dp`、`borderButton=2.5.dp`、`borderChip=2.dp`、`corner=0.dp`、`cornerSmall=0.dp`、`skewStampDeg=-10f`、`badgeRotationDeg=-8f`（**全直角**） | 【全局】 |
| `model/PersonalityShadow.kt` + `manga/MangaShadow.kt` | 硬阴影偏移：card (6,6)dp、button (4,4)dp、modal (14,14)dp、blur=0.dp、pressTranslate=4.dp（**零模糊**） | 【全局】 |
| `components/surfaces/KomiSurface.kt` | Manga 分支：elevation Flat=阴影0/边3dp，Card 6/3，Raised 10/3，Modal 14/4；`topEdgeOnly=true` 时边宽 = max(border,4dp) 且只画顶部粗线；shape=RoundedCornerShape(corner=0)；fill Surface/Tinted→surface、Background→background；可点击→inkFocusRing + inkPress(pressInset=2, hoverLift=3, shadow=Square(elev.shadow)) + combinedClickable(indication null)；不可点但有阴影→hardShadow；`screentone` None/Corner/Fill → screentoneCorner(onSurface, screentoneOpacity, boost)/screentoneFill；边框用 colors.outline；`tilt` 旋转；corner=0 时不 clip | 【全局组件】【运行时/手势】 |
| `model/PersonalityMotion.kt` + `manga/MangaMotion.kt` | MotionLevel FULL/SUBTLE/OFF；springs：fastSpatial(0.9,1400)、defaultSpatial(0.9,700)、bouncySpatial(0.9,1400)、fastEffects(1,3800)、defaultEffects(1,1600)、slowEffects(1,800)（dampingRatio, stiffness）；时长 FULL 150/300/500ms、SUBTLE 100/200/350、OFF 0/0/0；ambientMs=1000；`animates=level!=OFF`；OFF 时 spec 退化为 snap() | 【全局】 |
| `components/reviews/ReviewVotes.kt`、`StarRating.kt`、`RatingSummaryPanel.kt`、`ReviewReply.kt` 等 | 局部印章/贴纸旋转、硬阴影与描边量：RatingSummaryPanel 的 AverageBadge 76dp rotate(-4f) hardShadow(3,3)+primary 底+3dp outline（Classic 88dp Cookie9Sided 入场 -40f→0 bouncySpatial）；StarBar Manga 直角、轨道 12dp surface+2dp border；ReviewVotes VotePill 高 36dp hardShadow(2,2)+border 2dp outline + 内段直角、选中 pop 1.0→1.35→1；ReviewReply SpeechBubbleShape 直角?（圆角 18dp）surface+2dp outline；ReviewsEmpty 40dp 星图标外 -4f 方牌 hardShadow(3,3)+surface+3dp outline | 【局部】 |
| `feature/details/.../AppHeader.kt`、`HeaderPlatformTiles.kt` | 详情头部 KomiSurface(Tinted, screentone=Corner, padding lg)；Manga 状态 StatusSticker 贴在面板右上角 `offset(x=sm, y=-md)` 伸到面板之外，容器预留 top md/end sm；HeaderPicture 84dp 直角框（Classic 80dp MorphShape Cookie4Sided→Circle）+ MANGA_PICTURE_TILT=-3f + hardShadow(4,4)+3dp outline，Manga **不播**入场 morph/scale（Classic POP_START_SCALE=0.6f）；平台磁贴 Manga 每块独立 RectangleShape + hardShadow(2,2)+2dp outline、间距 sm（Classic 连成 Dock，CONNECTED_GAP + 内角动画）；磁贴入场 alpha+translationY(ENTRANCE_RISE) bouncySpatial | 【局部】 |

---

## 4. 字体（display/body/mono、按脚本回退、字号/大写/字距/行高）

| 证据 | 内容 | 标注 |
|---|---|---|
| `personality/model/PersonalityType.kt` + `manga/MangaType.kt` | `uppercaseHeadings=true`；role 与数值：display 32sp/36sp/letterSpacing .01em（Anton，重量 Normal）、displayEmphasized 同、screenTitle 24/28/.01、sectionTitle 20/24/.02、cardTitle=body Bold 16/24、itemTitle=body SemiBold 16/24、body 14/20、reading 16/24、caption 12/16（fontFeatureSettings "tnum"）、mono 12/16、labelLarge SemiBold 16/24/.01、label SemiBold 14/20/.01、labelSmall SemiBold 12/16/.02、overline Bold 11/16/.08、stamp=display 14/16/.06、numeral=display 24/28/.01 | 【全局】 |
| `personality/manga/MangaFonts.kt` + `personality/fonts/KomiScript.kt` + `KomiFontFamily.kt` | `withMangaFonts(script)` 按 KomiScript 切 display 字体：Latin Anton、Cyrillic Oswald(+Bold)、Arabic Lalezar、Devanagari Khand、Bengali BalooDa2、HanSimplified ZCOOL QingKe HuangYou、Japanese DelaGothicOne、Korean BlackHanSans；body 按脚本用 Noto Sans 对应变体（Ar/Devanagari/Bengali/SC/JP/KR），mono JetBrainsMono；KomiScript 按语言 tag（ru/ar/hi/bn/zh/ja/ko）回退 Latin；字体经 `org.jetbrains.compose.resources.Font` 从 `Res.font.*` 加载（anton_regular、jetbrains_mono、nunito、geist_mono、oswald、lalezar、khand、baloo_da_2、zcool_qingke_huangyou、dela_gothic_one、black_han_sans、noto_sans 系列）；Anton/Mono 用 `FontSynthesis.None`（单字重，**禁合成粗体**）；`heavy()` 单资源绑定 Normal/Medium/SemiBold/Bold/Black | 【全局】【运行时依赖 languageTag】 |
| `components/text/KomiText.kt` + `KomiTextRole.kt` | 文本统一入口；14 个 role：Display/ScreenTitle/SectionTitle/Overline/Stamp 等 Heading→Manga 大写；其余 AsWritten；KomiTextCase.Heading 仅当 `personality.type.uppercaseHeadings`，且按 appLocale 执行 `toUpperCase()`；默认色 colors.onSurface；AnnotatedString 重载不自动大写 | 【全局】 |
| `components/text/KomiHeadline.kt` | Manga 标题装饰：Stamp=12×22dp 斜切 30% 平行四边形（primary 填 + 2dp outline）+10dp 间距；SpeedLines=24×24dp Canvas 4 条 3dp 右斜线 | 【全局组件】 |
| `components/markdown/MarkdownUtils.kt`、`SyntaxHighlightedCode.kt`、`AlertBlockQuote.kt`、`ExpandableDetails.kt` | Markdown 映射：h1 headlineMedium/h2 titleLarge/h3 titleMedium/h4-h5 titleSmall/h6 labelMedium/bodyLarge；code/内联 code 用 mono.fontFamily + surfaceContainerHigh + RoundedCornerShape(cornerSmall)=0；AlertBlockQuote 用 shape.corner；语法高亮颜色硬编码 | 【全局内容渲染】 |

---

## 5. 图标与插画/占位图

| 证据 | 内容 | 标注 |
|---|---|---|
| `components/icon/KomiIcon.kt` | 仅包裹 M3 Icon 并取 LocalContentColor，**没有**墨线重绘；MangaPersonality.inkedIcons 开关仅作为数据字段 | 【全局组件】 |
| `components/GitHubStoreImage.kt` | Coil AsyncImagePainter，不感知 personality，由调用方传 colorFilter/overlay；Loading 用 CircularWavyProgressIndicator（Manga 需要统一 spinner 观感），Error 用半尺寸 Warning 图标 | 【全局组件】 |
| `components/InstalledAppIcon.kt` | expect/actual；FallbackAppIcon 用 `Res.drawable.app_icon` 或 Coil；无 Manga 专属插画 | 【全局组件】 |
| `components/cards/KomiRepoCard.kt` | Manga 无图占位：screentoneFill(opacity+0.06)+MonogramText（fontSize=size*0.46sp，display 字体自动大写）；有图：halftoneOverlay(onSurface, screentoneOpacity+0.06)+InkAvatarFilterDay/Night（ColorMatrix：saturation .15、contrast 1.15/1.05、brightness 1.02/.95，luma 0.299/0.587/0.114）；图标块 40/60dp 方框 surface+2.5dp outline（Classic 圆角 14dp + surfaceVariant 无滤镜） | 【全局组件】 |
| `components/cards/DiscoveryRepoCard.kt` | 长按→KomiSheet Bottom 标题 fullName + RepoActionRow（icon22、padding 8/14、spacing14）；隐藏操作 error 色 | 【局部】 |
| 全仓库 | **没有任何 Manga 专属位图插画/纹理资源**：全部装饰为 Canvas/Shader/Shape + 矢量图标 + Monogram 字母占位；图片统一被 Coil 的 ColorMatrix 做旧/网点化 | 【程序化】 |

---

## 6. 组件层样式变体（Manga 分支）

基目录 `core/presentation/.../components/`：

| 组件 | Manga 样式要点 | 标注 |
|---|---|---|
| `buttons/KomiButton.kt` + `KomiButtonRoles.kt` | variant Primary/Tonal/Outline/Text/Destructive × size Sm/Md/Lg；尺寸 metrics：Sm 高34/hpad14/LabelSmall/icon15/gap7/shadow3/border1.5，Md 44/20/Label/18/9/4/2.5，Lg 54/26/LabelLarge/22/10/5/3；Text 扁平无阴影无边框；其余 inkPress(shadow=metrics.shadow) + border(metrics.border) + inkFocusRing + indication null；**emphasized 且 Primary/Destructive 时叠加 speedLines(content, opacity=.16f) 作为背景纹理**；禁用容器与内容 α.45；loading 用 2dp CircularProgressIndicator；内容色经 `model/ColorContrast.kt` ensureContrast | 【全局组件】【程序化】 |
| `buttons/KomiIconButton.kt` + `KomiIconButtonSize.kt` | MinTouchTarget 44dp；Metrics Sm 盒34/icon18/shadow3/border1.5、Md 42/20/4/2.5、Lg 48/22/4/2.5；Tonal 等 variant 加硬阴影+inkPress+inkFocusRing，工具提示 `KomiTooltip` 包裹 | 【全局组件】 |
| `buttons/KomiFab.kt` | 56dp 圆角 cornerSmall(0)；hardShadow offset=(5-5*press)dp；primary 底+3dp outline；有 label 时高 56/hpad20/icon22/gap10/LabelLarge；inkFocusRing(focused||hovered)；indication null | 【全局组件】【运行时/手势】 |
| `buttons/KomiSoftIconButton.kt` | 通用分支；40dp 默认；accent=true→primaryTint 底，否则 1dp outlineVariant 边；圆角 cornerSmall；icon=size*.5 | 通用 |
| `buttons/KomiCookieButton.kt` | Classic 专用（MorphShape Cookie9Sided→Circle、按压缩放 0.8、图标转 180°、Confirm 触觉、6dp 阴影） | 不适用于 Manga |
| `buttons/BarIcon.kt` | 栏内图标 AnimatedContent 切换（打开菜单变 Close）scaleIn(bouncySpatial)+fadeIn/fadeOut(fastEffects)，24dp | 通用动效 |
| `buttons/KomiSegmented.kt` + `KomiActionRow.kt` | Manga 分段：行高=metrics.box；整组 hardShadow(metrics.shadow, RoundedCornerShape(cornerSmall=0)) + surface 底 + border(metrics.border, outline) + clip；项间画竖分隔线宽=metrics.border 贯穿高度、色 outline；选中 primary 底 onPrimary；hover surfaceVariant；无 ripple；inkFocusRing(primary)；文本 role=Stamp。ActionRow：Manga 间距 showLabels?lg:md，separator=KomiVerticalDivider 高 box*0.66，溢出按钮 Tonal，tags 用 LabelSmall | 【全局组件】【程序化】 |
| `chips/KomiChip.kt` | kind Info/Filter/Input/Tonal × Sm/Md；Manga 中 Filter/Input 为 filter：**奇数 index 倾斜 +0.4°，偶数 -0.4°**（手贴错落感，仅 Filter 且 tilt=true 且非复合 count/Input）；selected → fg onPrimary/bg primary；未选 filter → surface 底；其他 → background 底；**选中 Filter 才有 hardShadow(2.5,2.5)**；形状：Filter 用 `chipStampShape(8°)` 平行四边形（按 height*tan(8°) 斜切），否则 RectangleShape；边框 metrics.border；按压 Y 位移 1dp*pressProgress；inkFocusRing(primary)；选中 Filter 文本 role=Stamp，否则 LabelSmall；count 用 Mono + 胶囊（onPrimaryTint/surfaceVariant，padX4）；Input 内 20dp Close 图标。Metrics：filter Sm 高26/hpad11/icon14/border2.5、Md 34/14/16/2.5；非 filter Sm 24/9/13/2、Md 28/10/14/2 | 【全局组件】【运行时/手势】 |
| `badge/KomiBadge.kt` | Manga：fill Neutral→primary 否则 error；fg onPrimary/onError；Sm 高16/border2/shadow1.5/padX4/dot9，Md 20/2/2/5/11；hardShadow(metrics.shadow)+border outline；animate 用 Animatable fastSpatial() pop scale 0→1（MotionLevel.OFF 直接 1）；tilt rotateZ=-4f；文本 labelSmall+tnum；KomiBadgedBox Manga 手绘 Box+graphicsLayer translation(offset 5dp,-5dp) | 【全局组件】【运行时】 |
| `lists/KomiList.kt` | Manga：KomiListContainer = hardShadow(4,4) RectangleShape + surface 底 + border(borderPanel=3dp)；Classic 分段圆角。KomiListRow：padding 14/12、间距14；标题 ItemTitle；selected/hovered 填 surfaceVariant；选中左侧 5dp primary 竖条（SelectionBarWidth=5.dp drawRect）；分割线 drawBehind 2dp outline（Classic 1dp outlineVariant 且缩进 56dp）；Manga 不 clip；inkFocusRing；前导图标 42dp 方框 bg=background + border(borderChip=2dp) + icon22（Classic 40dp CircleShape）；禁用 α.45；indication null。Trailing：Chevron/None/UnreadDot(8dp error)/Value(Mono)/Badge(Manga 方角 primary 底 + Mono)/Toggle(KomiSwitch) | 【全局组件】 |
| `dividers/KomiDivider.kt` | Manga 默认 2.5dp（Classic 1dp），色 colors.divider（ink α.4）；垂直版同 | 【全局】 |
| `progress/KomiProgress.kt` | KomiCircularProgress：Manga CircularProgressIndicator strokeWidth 4dp StrokeCap.Butt（Classic CircularWavy）；确定进度同；KomiLinearProgress：Manga LinearProgressIndicator trackColor=surfaceVariant、cap Butt；KomiLoadingIndicator：Manga 小 ink spinner，Classic 形状变形 | 【全局组件】 |
| `refresh/KomiPullToRefresh.kt` | PullToRefreshBox 标准实现，indicator 容器 surface 色 primary，Manga 无额外风格 | 通用 |
| `inputs/KomiTextField.kt` | Manga：label Overline + required 星号（primary/onSurface，error 红）；输入框 Row + hardShadow(metrics.shadow, RectangleShape, 色=error/聚焦 primary/shadow) + background(enabled?surface:surfaceVariant) + border(metrics.border + 聚焦且无 accent 且非 error 时 +0.5dp) 直角；单行 heightIn(min metrics.height)+hpad；多行 padding10；textStyle=reading onSurface；cursor primary/onSurface；placeholder reading onSurfaceVariant；supporting Caption；showClear=clearable&&enabled&&非空&&trailing==null，ClearButton=iconSize+7 方框 background 底+2dp outline 边+Close（iconSize-5）；metrics Sm 38/11/16/2.5/3、Md 46/12/19/3/4、Lg 54/14/21/3/5（高/hpad/icon/border/shadow）；password 切换可见图标；禁用 α.5 | 【全局组件】【运行时/焦点】 |
| `inputs/KomiCheckbox.kt` / `KomiRadioButton.kt` / `KomiSwitch.kt` / `KomiSlider.kt` | Checkbox：22dp 直角方框，animateColor 选中 primary 否则 surface + 2.5dp outline 边 + 选中 15dp Check onPrimary；inkFocusRing；禁用 α.45。Radio：22dp 直角方框 + 内部 11dp 方块 scale 0→1 primary。Switch：track 52×30dp cornerSmall、thumb 22dp、选中 track primary 否则 surfaceVariant、thumb offset 选中 44dp 否则 4dp、thumb onPrimary/ surface、thumb 边 2dp outline、track 边 2.5dp outline、inkFocusRing、animateColorAsState/animateDpAsState。Slider：沿用 M3 配色（primary/surfaceVariant/outline） | 【全局组件】【运行时】 |
| `overlays/KomiSheet.kt` + `KomiSheetPlacement.kt` | placement Bottom/Center/Auto（compact→Bottom 否则 Center）；maxWidth 520dp。Manga Bottom：ModalBottomSheet shape=RectangleShape、container=background、scrim=scrimOverlay、dragHandle=null、顶部 4dp outline 条；内容 padding top14/bottom22/h16、maxHeight=屏高*.85；内部右上角 screentoneCorner(onSurface, screentoneOpacity, boost=1.6f, 150×110dp)；标题行 10×18dp primary 斜切 MangaMarkerShape（21% 高度斜切）+2dp outline 边 + CardTitle + titleJp Caption。Manga Center：Dialog(usePlatformDefaultWidth=false)，入场 animateFloat defaultSpatial：scale 0.92→1、alpha、rotationZ -0.5→0；hardShadow(14,14)+background+border(borderPanel+1dp=4dp)；右上 CloseStamp 44dp 点击区/38dp 方框 surface+3dp outline+3,3 硬阴影+Close18；grabber 46×5dp outline；padding top20/bottom24；maxHeight .9；reserveCloseSpace 44dp | 【全局弹层】【运行时/手势】 |
| `overlays/KomiDialog.kt` | Manga 用 Dialog 包 KomiSurface(Modal elevation)+padding20+垂直 spaced14+右对齐 actions；Classic AlertDialog/裸 content | 【全局弹层】 |
| `overlays/KomiDropdown.kt` / `KomiMenuList.kt` / `KomiMenuEntry.kt` | 桌面/宽屏：DropdownMenu 直角、container=surface、tonal0、shadow0、border 3dp outline；compact 且不在 bar → KomiSheet(Bottom)+KomiMenuList。MangaMenuEntries：分隔 2dp colors.divider；MenuRow minHeight40dp、hover/press 背景 pressOverlay、indication null、inkFocusRing、padX14、间距11、icon17dp、label Label、副标题 Caption、选中 Check16dp primary、Danger→error、禁用 α.4；LocalMenuOpen 让栏内按钮切换 close | 【全局弹层】【运行时/手势】 |
| `overlays/KomiToast.kt` / `KomiToastTone.kt` | ToastHost 底部 Column padding16 间距10；duration 4000ms（带 action 6000ms），hover 暂停进度条（tween LinearEasing），MotionLevel.OFF 禁动。入场 slideInVertically(defaultSpatial)+fadeIn+scaleIn(0.96)。MangaToastPanel：maxWidth440、hardShadow(5,5)+surface+3dp outline；Row pad 12/11/12 间距11；tone emblem 30dp 方框 rotate(-4f)+cue 色（Success statusReady/Warning statusWarning/Danger statusError/Info ink/Default accent）+border2.5 outline+icon18；cueOn Info 用 background 否则 onError；message Body 两行；action accent 色 Label；关闭 26dp 方框 background+2dp outline+13dp Close；底部 4dp 进度条 scaleX、色 Default→accent 否则 cue；MotionLevel.FULL 且有 sfx→SfxKicker（右上、Anton sectionTitle、scale .4→1.15→1、alpha 0→1→0、rotation -8f、tween short/long+mediumMs 延迟） | 【全局弹层】【运行时】 |
| `overlays/KomiTooltip.kt` | Plain/Rich Tooltip Manga 均为 RectangleShape、container=onSurface、content=surface；Coachmark 一次性引导 | 【全局组件】 |
| `bars/KomiTopBar.kt` + `TopBarLocals.kt` | Manga Masthead 背景=background、Compact=surface；clipToBounds + `speedLineWash(onSurface)`；Masthead padding 16/8/16/12，Compact min高54 padding8/0；标题 style=screenTitle 自动大写，titleAccent 子串用 SpanStyle(primary)；subtitle Overline onSurfaceVariant；leading 默认 KomiIconButton(ArrowBack, Tonal)；actions 间距8；support centerTitle；search≠null 时 SearchTopBar 横排(leading+输入+actions) hpad lg vpad md 间距10。TopBarLocals 提供 LocalInBar、LocalScaffoldChrome（Classic 滚动隐藏） | 【全局外壳】【程序化】 |
| `bars/KomiBottomBar.kt` | Manga Row fillMaxWidth 背景 surface + navigationBarsPadding + 高 66dp；每项 weight(1)；点击 indication null + inkFocusRing；图标胶囊 48×30dp：选中 primary 底 + 2.5dp outline 边 + icon20 onPrimary，否则透明；图标下 4dp + LabelSmall（选中 onSurface 否则 onSurfaceVariant）；badge Sm。Classic 用 M3 ShortNavigationBar | 【全局外壳】 |
| `bars/KomiActionBar.kt` | Row fillMaxWidth + navigationBarsPadding + padding(start lg,end lg,top sm,bottom md)、间距 md；Manga back 用 KomiIconButton(ArrowBack)，actions Row 间距 sm，FAB 原样；Classic back 用 CookieButton + HorizontalFloatingToolbar（经典专属） | 【全局外壳】 |
| `bars/KomiTabCard.kt` | Classic 专用底部卡片（corner 28dp、surfaceContainerHigh、阴影6dp、maxWidth560、FoldedHeight=80、nestedScroll 折叠、共享元素 "komi-tab-card"、ime 处理、Confirm 触觉）——**Manga 不适用** | 不适用 |
| `scaffold/KomiScaffold.kt` | Manga：container=background/onBackground；有 topBar 时其下方画 3dp outline 分割线；bottomBar 上方 3dp 分割线；`grid=true` → 整屏 `gridPaper(onSurface, gridOpacity)`；`screentone=true` → 整屏 `screentoneFill(onSurface, screentoneOpacity)`；Classic 的 tabCard/滚动隐藏顶栏不出现；Toast host/overlay | 【全局外壳】【程序化】 |
| `status/StatusColors.kt` + `StatusPalette.kt` | 15 个状态色（issue/pull open/merged/closed、severity critical/high/medium/low/unknown、ready/warning/error、signature/privileged），按 Light/Dark 选取，**不随纸色重映射**（Manga 下 Light 集合用于 DAY/NORD? 实际 dark=isDark 决定，与 Classic 一致）；Light：open/pullOpen #1A7F37、closed/merged #8250DF、pullClosed #CF222E、critical #B3261E、high #CF222E、medium #BC4C00、low #9A6700、unknown #6E7781、ready #1A7F37、warning #9A6700、error #CF222E、sig #0969DA、priv #BC4C00；Dark：#3FB950/#A371F7/#3FB950/#A371F7/#F85149/#FF6B5E/#F85149/#DB6D28/#D29922/#8B949E/#3FB950/#D29922/#F85149/#58A6FF/#DB6D28 | 【全局状态色】 |
| `reviews/*`、`adaptive/AdaptiveListDetail.kt`、`discovery/DiscoveryFeed.kt`、`cards/*` | 上述各文件见第 3/5 节与外部分组说明（ReviewCard、RatingSummaryPanel、ReviewReply、ReviewVotes、StarRating、AdaptiveListDetail、DiscoveryChipRow 等） | 见各节 |
| `markdown/*` | 见第 4 节 | 见第 4 节 |

---

## 7. 动效

- 【全局】`PersonalityMotion` + `MangaMotion.kt`：MotionLevel FULL/SUBTLE/OFF 三档 + 6 个 spring（见第 3 节）；`animates=level!=OFF`；`spec` 在 OFF 时退化为 snap()。宿主需为每个 spring、每组短/中/长时长以及 OFF 退化提供等价控制。
- 【全局】页面切换（`AppNavigation.kt` 底部 tab 切换用 motion.medium() 水平滑入+淡入）；`AdaptiveDetailPaneContent.kt` 用 motion.medium()。
- 【全局/组件】按压位移 + 硬阴影收缩（`InkPress.kt`，layout/draw 阶段读进度）；KomiButton/KomiIconButton/KomiFab/KomiChip/KomiListRow/KomiSurface 的按压与悬停；Badge pop（fastSpatial）；Check/Switch 的 animateColorAsState/animateDpAsState；Segmented/Chip 无 ripple 靠位移+焦点环替代。
- 【局部/运行时】吐司入场/进度条/悬停暂停/SfxKicker；BottomSheet/CenterDialog 入场（scale 0.92→1、rotation -0.5→0，defaultSpatial）；Toast 进度条 tween(LinearEasing)；ReviewVotes 选中 pop 1.0→1.35→1 与分数 AnimatedContent；StarRatingInput pop 1.3 与 45ms 错峰；RatingSummaryPanel 的 BAR_STAGGER_MILLIS=60；详情页平台磁贴入场（alpha+translationY，bouncySpatial）；Detail Header 的 Classic 入场 morph 在 Manga 中**禁用**。
- 【桌面】hover 抬升（hoverLift）与阴影增大（hoverGrow）；Close 图标 AnimatedContent（bouncySpatial / fastEffects）。

---

## 8. 全局外壳与安全区、状态与系统栏

- 【全局】`composeApp/.../Main.kt`：根层 `PersonalityTheme(...){ AppNavigation(...) }`；Manga 纸张与系统深浅色解耦。
- 【全局】`app/navigation/AppNavigation.kt`（约 150–175 行）：`text` 背景 = colors.background；tabCard 仅 Classic 且非桌面；`NavHost` 背景取 `LocalPersonality.current.colors.background`。
- 【全局】`app/navigation/DesktopSidebar.kt`：Manga 侧栏背景 surface；右侧描边 Manga 3dp colors.outline（Classic 1dp outlineVariant）；rail 宽 Manga 62dp；分组标题 usesDecor 时显示日语 kicker（约 242 行）和 30×2.5dp outline 横线；usesDecor 在 238/311 行分支。导航项选中态：Active 项 hardShadow + primary 底（TweaksDesktopContent 侧栏同理 3,3 阴影 + primary + 2.5dp outline）。
- 【全局】`components/scaffold/KomiScaffold.kt`：整屏 `gridPaper` 与 `screentoneFill`（见第 6 节）；顶/底栏 3dp outline 分割线。
- 【安全区】`KomiBottomBar`、`KomiActionBar` 使用 `navigationBarsPadding()`；KomiScaffold 经 Material Scaffold 处理 insets；顶栏不单独加 statusBarsPadding 而由 Scaffold 处理（需宿主提供同等 insets 传递机制）。
- 【Android 系统栏】`androidApp/.../MainActivity.kt:59` `enableEdgeToEdge()`；113 行 `onResolvedDarkTheme → updateSystemBars(isDarkTheme)`；`androidApp/.../utils/SystemBarUtils.kt`：`WindowCompat.setDecorFitsSystemWindows(window, false)` + `WindowInsetsControllerCompat.isAppearanceLightStatusBars/NavigationBars = !isDarkTheme`。**系统栏明暗只跟随 Classic 的 resolvedDarkTheme，Manga 的 Day/Night/Nord 不驱动系统栏配色**（需注意移植时是否保留这一行为）。
- 【桌面外壳】`composeApp/src/jvmMain/.../DesktopApp.kt`：`Window(...)`；`applyWindowsImmersiveDarkMode`/`applyMacosWindowAppearance` 跟随 resolvedDarkTheme；`desktop/WindowsDarkTitleBar.kt`、`WindowStateStore.kt`。Manga 在桌面上改用自绘侧栏（见上）而非系统标题栏风格。
- 【iOS】未在 `composeApp` 找到 `MainViewController.kt`（可能在 `iosApp/`，本轮未核）。
- 【全局设置外壳】`feature/tweaks/.../components/shell/`：SettingsGroup/SettingsRow 无 Manga 分支，仅靠主题 token 自动跟随；SettingsSectionHead 的 SkewedStamp + kicker；SettingsValuePill 高32 hardShadow(2,2)+surface+2.5 outline；TweaksDesktopContent 侧栏 230dp surface+3dp 右线、激活行 hardShadow(3,3)+primary+2.5 outline、网格用 gridPaper；多个 Root 页（SkippedUpdatesRoot/MirrorPickerRoot/LicensesRoot/HostTokensRoot/HiddenRepositoriesRoot/AppInfoRoot/TweaksRoot:211）传 `KomiScaffold(screentone=true)` 启用整屏点阵。

---

## 9. Manga 风格完整复刻视觉能力清单（可勾选）

### A. 主题与色板
- [ ] Personality 抽象（colors/type/shape/shadow/motion/decor + usesDecor）
- [ ] 纸色 × 3 套完整 token（Day/Night/Nord，含 screentoneOpacity/gridOpacity/divider α）
- [ ] 5 个强调色（MONO/CRIMSON/COBALT/SUN/FROST）与 onPrimary 反色
- [ ] 派生色（primaryTint .12 / onPrimaryTint .20 / errorTint .12 / pressOverlay .10 / disabledContent .38 / disabledContainer .12 / scrimOverlay .5）
- [ ] 跨 personality 映射（WALLPAPER→CRIMSON；PaperId 映射）与独立持久化
- [ ] Manga 纸张独立于系统深浅色；Classic 才用 resolvedDarkTheme
- [ ] M3 颜色/字体桥接（toMaterialColorScheme / toMaterialTypography）
- [ ] 设置页 Paper 分段 + 5 色板（方角、硬阴影选中、MONO 硬分半渐变）

### B. 程序化装饰
- [ ] 点阵平铺 dotTileBrush（ImageBitmap + ImageShader Repeated）
- [ ] hardShadow（drawBehind/drawWithCache 平移 drawOutline，零模糊）
- [ ] 内容上叠加 screentone（点半径 1.1 / 间距 5）与 halftoneOverlay（Multiply）
- [ ] 内容后绘制 screentoneCorner（120×90dp 右上、径向渐隐 maskRadius=对角线*.7、boost）与 screentoneFill（1/6）
- [ ] speedLines（120 辐条 / α.12 / 1.2f）与 speedLineWash（56 辐条 / α.16 / reach 130dp 渐变）
- [ ] StarburstShape（12 齿 / innerRatio .66）
- [ ] gridPaper（1dp 线 / cell 26dp，整屏默认开）
- [ ] 标题装饰 Stamp（12×22dp 30% 斜切）/ SpeedLines（24×24dp 4 条 3dp）/ None
- [ ] 卡片徽章：RankStamp（52dp 圆 + 内环 + rotate -8f）、BurstBadge（58dp 星芒 + Stamp -6f）、NewReleaseStamp（≤7 天，rotate 2f）
- [ ] SkewedStamp 分组标题（斜切 21% / 10dp 间距）与日语 kicker 17 槽
- [ ] 详情面板 Corner 网点 + 贴纸溢出面板右上角

### C. Ink 形状/修饰
- [ ] 全直角 corner=0/cornerSmall=0
- [ ] 描边三档 borderPanel 3 / borderButton 2.5 / borderChip 2，topEdgeOnly 4dp 顶线
- [ ] 硬阴影三档 offsets card 6 / button 4 / modal 14，blur 0
- [ ] inkPress 按压面位移+阴影收缩（pressInset 1/2，hoverLift 2/3，hoverGrow 3）
- [ ] inkFocusRing（3dp 宽、外扩 3dp）替代 ripple（indication=null）
- [ ] chipStampShape 8° 斜切卡 + 奇偶 index ±0.4° 错落
- [ ] speechBubble（18dp 圆/16dp 尾）等手作 Shape 的回退

### D. 字体与文字
- [ ] Anton / Oswald / Lalezar / Khand / BalooDa2 / ZCOOL QingKe HuangYou / DelaGothicOne / BlackHanSans 按脚本选择 + Noto Sans 6 变体
- [ ] JetBrains Mono 单一 mono
- [ ] FontSynthesis.None 禁合成粗体、单资源 heavy() 绑定
- [ ] 14 种 role 的 size/lineHeight/letterSpacing 表（含 tnum 数字特性）
- [ ] uppercaseHeadings 自动 toUpperCase（仅 Heading 类，AnnotatedString 除外）+ 按 appLocale
- [ ] Markdown 标题/代码/引用/折叠块走主题 token 并跟随 mono

### E. 图标与图片
- [ ] 无 Manga 位图资源：矢量图标 + Monogram 占位（size*.46sp display 大写）
- [ ] 图片 ColorMatrix 印墨滤镜（sat .15 / contrast 1.15/1.05 / brightness 1.02/.95）
- [ ] 头像/图标网点叠加（opacity+0.06）与方框描边 2.5dp
- [ ] 图片加载/失败/占位状态与统一 spinner 观感

### F. 组件层
- [ ] Button 5 variant × 3 size（metrics 高度/hpad/icon/gap/shadow/border 全表）+ emphasized 速度线纹理 + 禁用 α.45 + loading
- [ ] IconButton 3 size（44dp 最小触控、硬阴影/边框/焦点环）+ Tooltip
- [ ] FAB 56dp（阴影随按压收缩、3dp outline、label 变体）
- [ ] Segmented（整组硬阴影+描边+项间竖线+Stamp 文本）/ ActionRow（间距与分隔线规则）
- [ ] Chip 4 kind × 2 size（斜切/倾斜/selected 硬阴影/count/Close/Input）
- [ ] Badge（Sm/Md、硬阴影、rotate -4f、pop 动画、BadgedBox 偏移）
- [ ] List（硬阴影 4,4 + 3dp 边、42dp 方框前导、5dp 选中竖条、2dp 分割、Trailing 5 种）
- [ ] Divider 2.5dp/ink α.4
- [ ] Progress（Butt 4dp、Linear track、Manga spinner）
- [ ] TextField 3 size（硬阴影随焦点变色、聚焦 +0.5dp 边、Clear/Password、直角、Overline label）
- [ ] Checkbox/Radio/Switch（直角、方块 thumb、inkFocusRing、动画）
- [ ] Slider（M3 配色回退）
- [ ] Sheet Bottom/Center（斜切标题、Corner 网点 boost1.6、4dp 顶条、Center 入场 scale/rotate、CloseStamp 硬阴影）
- [ ] Dialog（Modal KomiSurface）
- [ ] Dropdown/Menu（3dp 边框、surface 容器、菜单行 hover/press overlay、Danger、Check）
- [ ] Toast（5 tone、emblem 方框 rotate、进度条、hover 暂停、SfxKicker）
- [ ] Tooltip（反转色、直角）
- [ ] TopBar（speedLineWash 背景、3/4 inset 布局、accent 高亮子串、大写）
- [ ] BottomBar（66dp、48×30dp 图标胶囊、选中描边、LabelSmall）
- [ ] ActionBar（托盘/图标按钮间距）
- [ ] Scaffold（整屏网格/点阵、顶底 3dp 分割线、toast/overlay）
- [ ] Reviews 子组件（RatingSummary 印章、StarBar、VotePill、Reply 气泡、StarRating/Input）
- [ ] RepoCard（角网点头像/滤镜/Monogram、feed 徽章、平台 chip FlowRow、统计行、Diamond 分隔）
- [ ] 空态（40dp 星牌 rotate -4f）

### G. 动效
- [ ] MotionLevel 三档 + 6 spring + 6 时长 + OFF→snap + ambientMs
- [ ] 按压/悬停位移（layout/draw 阶段读取）
- [ ] 入场动画（Badge pop、Reviews stagger、StarRatingInput、磁贴浮起、CenterDialog、Toast）
- [ ] 页面切换/列表-详情过渡（motion.medium）
- [ ] 图标切换 AnimatedContent（BarIcon）
- [ ] 数量/分数 AnimatedContent 滚动
- [ ] SfxKicker 弹入（scale/rotation/alpha 路径）
- [ ] Manga 中禁用的 Classic 入场（cookie morph、PLAY_START 缩放）

### H. 外壳/安全区/系统
- [ ] edge-to-edge + WindowInsetsController（status/nav 图标明暗）
- [ ] navigationBarsPadding（底栏/动作栏）
- [ ] 桌面侧栏 62dp rail / 3dp 线 / 日语分组 kicker；230dp 设置侧栏
- [ ] 窗口外观（Windows immersive dark title bar / macOS appearance / WindowStateStore）
- [ ] iOS/其他目标入口与系统栏策略（待核）

---

## 10. 最容易被低估 / 最难通过配置复刻的 5 个点

1. **"贴纸压下"物理（InkPress）**：按压时修饰面位移 `(shadow - pressInset, ≥1dp)` 同时阴影收缩为 0，桌面 hover 反向抬升 `hoverLift/hoverGrow`，并在 layout/draw 阶段读取进度避免重组。这不是 ripple 或 Material elevation 参数可表达的；所有可点击组件（按钮/图标按钮/芯片/列表行/表面）都依赖它，且与 indication=null 一起替代全部水波纹。
2. **程序化点阵/网点的精确平铺与叠放层次**：点阵被烘焙成 ImageBitmap 作 ImageShader(Repeated) 平铺（点半径 1.1/间距 5，另有 4/1.1、1/6 变体）；`screentoneCorner` 需要在内容**之后**叠加、用径向渐隐 maskRadius=对角线*.7 且带 boost（Sheet 1.6）；`halftoneOverlay` 以 Multiply 混合画在图片**之上**；整屏 `screentoneFill` 由 Scaffold 开关切换。层序、混合模式、渐隐遮罩和每个调用点不一致的 boost 都难以用通用"背景图"替代。
3. **全应用双分支 + 零圆角/零模糊/硬阴影的同步切换**：不是改 Material Theme 就能完成——`MangaPersonality` 下几乎每个组件都有独立的 Manga 代码路径（Button/IconButton/FAB/Chip/Badge/List/TextField/Check/Radio/Switch/Segmented/Sheet/Menu/Toast/TopBar/BottomBar/Surface/Scaffold/Reviews/RepoCard…），同时 `corner=0`、blur=0、描边 2/2.5/3/4dp、阴影偏移 1.5~14dp 硬编码在各处；任何遗漏一个组件就会露出 Classic 的圆角/M3 Surface 外观。
4. **按脚本切换的 8 套 display 字体 + 按语言回退 + 禁合成粗体**：`withMangaFonts(script)` 按语言 tag（ru/ar/hi/bn/zh/ja/ko）动态选字体，body 按脚本切 Noto Sans 6 变体，且 Anton/Mono 用 `FontSynthesis.None` 单字重（任意 Bold 请求都不会假粗体，必须由 `heavy()` 显式绑定资源）；`uppercaseHeadings` 只在 Heading 类 role 生效、按 appLocale 转大写、AnnotatedString 不转。这要求宿主同时具备多脚本字体资源包、运行时语言→脚本回退与字形合成控制。
5. **倾斜/错落/贴纸溢出等"手作不规则"与运行时错误**：Chip 奇偶 ±0.4°、Badge -4f、RankStamp -8f、Picture -3f、空态 -4f、中心弹窗 rotation -0.5→0、标题 Stamp 平行四边形 30%/21% 斜切、状态贴纸 `offset(x=sm,y=-md)` 故意越出面板并反向为容器预留 `stickerRoom`、Detail 磁贴在 Manga 下要独立非连体布局且禁用 Classic 入场 morph。这类几何"不完美"全部单独编码，无法靠圆角/阴影 token 推导，且许多依赖 hover/focus/press/selected/dark/enabled 等运行时状态切换（如 TextField 阴影色随焦点变为 primary、error 变红）。
