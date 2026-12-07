/**
 * 玻璃主题参考实现运行时（原型，不是可合并补丁）
 *
 * 来源：navo 实验包 build/glass-preview 分支的 src/app/glassPreview.ts。
 * 作用：跟随播放封面创建模糊背景层（#glass-backdrop）与纱层（#glass-veil），并设置 html[data-glass="1"]。
 * 关闭：localStorage.setItem('bilimusic-glass-preview', 'off') 后重启。
 */
const STORAGE_KEY = 'bilimusic-glass-preview'
const PREVIEW_ATTR = 'glass'

function coverUrl(): string {
  const img = document.querySelector<HTMLImageElement>('.player-dock img')
  return img?.currentSrc || img?.src || ''
}

function ensureLayer(id: string, cssText: string): HTMLElement {
  let layer = document.getElementById(id)
  if (!layer) {
    layer = document.createElement('div')
    layer.id = id
    document.body.appendChild(layer)
  }
  layer.style.cssText = cssText
  return layer
}

function paintLayers() {
  const url = coverUrl()
  const backdrop = url
    ? `position:fixed;inset:-8%;z-index:-2;pointer-events:none;background-image:url("${url}");background-size:cover;background-position:center;filter:blur(48px) saturate(1.4) brightness(1.04);transform:scale(1.12);`
    : 'position:fixed;inset:-8%;z-index:-2;pointer-events:none;'
  ensureLayer('glass-backdrop', backdrop)
  ensureLayer(
    'glass-veil',
    'position:fixed;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,.7),rgba(255,255,255,.46) 40%,rgba(255,255,255,.64));'
  )
  return url
}

export function installGlassPreview() {
  try {
    if (localStorage.getItem(STORAGE_KEY) === 'off') return
  } catch {
    // Storage may be unavailable; the preview still runs.
  }
  document.documentElement.dataset[PREVIEW_ATTR] = '1'
  let painted = paintLayers()
  window.setInterval(() => {
    const url = coverUrl()
    if (url && url !== painted) painted = paintLayers()
  }, 1200)
}
