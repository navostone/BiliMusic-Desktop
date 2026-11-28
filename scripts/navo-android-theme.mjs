// 把 Android 原生窗口底色（含状态栏 / 导航栏）对齐到 Lucent 亮色与深色底。
// `tauri android init` 生成的 themes.xml 用的是裸的 MaterialComponents.DayNight，
// 状态栏会跟系统主题走（浅色下是深黑、深色下也可能不匹配），与 App 内主题不同步，
// 所以在 init 之后跑一遍这个脚本，把底色钉到 App 自己的两个底色上。
//
// 用法：node scripts/navo-android-theme.mjs [gen/android 路径]
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const genRoot = process.argv[2] ?? 'src-tauri/gen/android';
const resRoot = join(genRoot, 'app/src/main/res');

const LIGHT_SURFACE = '#F7F5F2';
const DARK_SURFACE = '#071019';
const STYLE_NAME = 'Theme.bilimusic_desktop';
const PARENT = 'Theme.MaterialComponents.DayNight.NoActionBar';

function ensureDir(dir) {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

function upsertColor(dir, name, value) {
  ensureDir(dir);
  const file = join(dir, 'colors.xml');
  let xml = existsSync(file)
    ? readFileSync(file, 'utf8')
    : '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n</resources>\n';
  const entry = `<color name="${name}">${value}</color>`;
  const existing = new RegExp(`<color name="${name}">[^<]*</color>`);
  xml = existing.test(xml) ? xml.replace(existing, entry) : xml.replace('</resources>', `  ${entry}\n</resources>`);
  writeFileSync(file, xml, 'utf8');
}

function writeTheme(dir, surface, lightBars) {
  ensureDir(dir);
  const items = [
    `<item name="android:windowBackground">@color/navo_surface</item>`,
    `<item name="android:statusBarColor">@color/navo_surface</item>`,
    `<item name="android:navigationBarColor">@color/navo_surface</item>`,
    `<item name="android:windowLightStatusBar">${lightBars}</item>`,
    `<item name="android:windowLightNavigationBar">${lightBars}</item>`,
    `<item name="android:forceDarkAllowed">false</item>`,
  ];
  const xml = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<resources>',
    `    <style name="${STYLE_NAME}" parent="${PARENT}">`,
    ...items.map((item) => `        ${item}`),
    '    </style>',
    '</resources>',
    '',
  ].join('\n');
  writeFileSync(join(dir, 'themes.xml'), xml, 'utf8');
}

if (!existsSync(resRoot)) {
  console.error(`找不到 Android 资源目录：${resRoot}（先跑 npx tauri android init）`);
  process.exit(1);
}

upsertColor(join(resRoot, 'values'), 'navo_surface', LIGHT_SURFACE);
upsertColor(join(resRoot, 'values-night'), 'navo_surface', DARK_SURFACE);
writeTheme(join(resRoot, 'values'), LIGHT_SURFACE, 'true');
writeTheme(join(resRoot, 'values-night'), DARK_SURFACE, 'false');

/*
 * MainActivity 里 `enableEdgeToEdge()` 的默认实现会给状态栏盖一层 90% 不透明的
 * 浅色/深色 scrim（0xE6FFFFFF / 0xE6000000），这就是「状态栏白条和页面不同色」的真凶。
 * 改成透明 scrim，让页面自己的底色一直铺到状态栏下面。
 */
function patchMainActivity() {
  const javaRoot = join(genRoot, 'app/src/main/java');
  if (!existsSync(javaRoot)) return false;
  const found = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'MainActivity.kt') found.push(full);
    }
  };
  walk(javaRoot);

  let patched = 0;
  for (const file of found) {
    const source = readFileSync(file, 'utf8');
    if (source.includes('SystemBarStyle.auto(Color.TRANSPARENT')) continue;
    let next = source;
    if (next.includes('enableEdgeToEdge()')) {
      next = next.replace(
        'enableEdgeToEdge()',
        [
          'enableEdgeToEdge(',
          '      statusBarStyle = SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT),',
          '      navigationBarStyle = SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT),',
          '    )',
        ].join('\n'),
      );
    } else {
      console.warn(`[navo-android-theme] ${file} 里没有 enableEdgeToEdge()，跳过`);
      continue;
    }
    const imports = [];
    if (!next.includes('import android.graphics.Color')) imports.push('import android.graphics.Color');
    if (!next.includes('import androidx.activity.SystemBarStyle')) {
      imports.push('import androidx.activity.SystemBarStyle');
    }
    if (imports.length) {
      next = next.replace(/import androidx\.activity\.enableEdgeToEdge/, (line) => `${imports.join('\n')}\n${line}`);
    }
    writeFileSync(file, next, 'utf8');
    patched += 1;
    console.log(`[navo-android-theme] 已把 ${file} 的 edge-to-edge scrim 改为透明`);
  }
  return patched > 0;
}

patchMainActivity();

console.log(`[navo-android-theme] 已写入：values=${LIGHT_SURFACE} / values-night=${DARK_SURFACE}`);

