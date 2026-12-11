import {create} from 'zustand'
import {GLASS_DEFAULT, GLASS_KEY, GLASS_LEGACY_KEY, parseGlass} from '../domain/glass'

export const useGlassStore = create<{enabled: boolean}>(() => ({enabled: GLASS_DEFAULT}))

const BACKDROP_ID = 'glass-backdrop'
const VEIL_ID = 'glass-veil'
const LIGHT_VEIL = 'linear-gradient(180deg,rgba(255,255,255,.82),rgba(255,255,255,.60) 40%,rgba(255,255,255,.76))'
const DARK_VEIL = 'linear-gradient(180deg,rgba(6,11,16,.74),rgba(6,11,16,.5) 40%,rgba(6,11,16,.68))'
const COVER_POLL_MS = 2000

function coverUrl(): string {
  const img = document.querySelector<HTMLImageElement>('.player-dock img')
  return img?.currentSrc || img?.src || ''
}

function layer(id: string): HTMLElement {
  const existing = document.getElementById(id)
  if (existing) return existing
  const element = document.createElement('div')
  element.id = id
  element.setAttribute('aria-hidden', 'true')
  document.body.appendChild(element)
  return element
}

let paintedCover = ''

function paintCover(force = false) {
  const url = coverUrl()
  if (!force && url === paintedCover) return
  paintedCover = url
  const backdrop = layer(BACKDROP_ID)
  backdrop.style.backgroundImage = url ? 'url("' + url + '")' : 'none'
}

function paintVeil() {
  const veil = layer(VEIL_ID)
  veil.style.background = document.documentElement.dataset.theme === 'light' ? LIGHT_VEIL : DARK_VEIL
}

function dropLayers() {
  document.getElementById(BACKDROP_ID)?.remove()
  document.getElementById(VEIL_ID)?.remove()
  paintedCover = ''
}

function apply(enabled: boolean) {
  const root = document.documentElement
  if (enabled) {
    root.dataset.glass = '1'
    layer(BACKDROP_ID)
    layer(VEIL_ID)
    paintCover(true)
    paintVeil()
  } else {
    delete root.dataset.glass
    dropLayers()
  }
  useGlassStore.setState({enabled})
}

function read(): boolean {
  try {
    const stored = localStorage.getItem(GLASS_KEY)
    if (stored !== null) return parseGlass(stored)
    const legacy = localStorage.getItem(GLASS_LEGACY_KEY)
    if (legacy !== null) return parseGlass(legacy, true)
  } catch {
    // Storage 不可用时退回默认值。
  }
  return GLASS_DEFAULT
}

export function setGlass(enabled: boolean) {
  apply(enabled)
  try {
    localStorage.setItem(GLASS_KEY, enabled ? '1' : '0')
    localStorage.removeItem(GLASS_LEGACY_KEY)
  } catch {
    // 内存中的开关仍然生效。
  }
}

/** 应用玻璃质感的偏好并跟随封面/明暗变化重绘图层；返回停止函数。 */
export function installGlassAppearance() {
  apply(read())
  const root = document.documentElement
  const painted = new MutationObserver(records => {
    if (!root.dataset.glass) return
    if (records.some(record => record.type === 'attributes' && record.attributeName === 'data-theme')) {
      paintVeil()
      return
    }
    paintCover()
  })
  painted.observe(root, {attributes: true, attributeFilter: ['data-theme', 'src']})
  painted.observe(document.body, {subtree: true, attributes: true, attributeFilter: ['src']})
  const poll = window.setInterval(() => {
    if (root.dataset.glass) paintCover()
  }, COVER_POLL_MS)
  function onStorage(event: StorageEvent) {
    if (event.key === GLASS_KEY || event.key === GLASS_LEGACY_KEY || event.key === null) apply(read())
  }
  window.addEventListener('storage', onStorage)
  return () => {
    window.clearInterval(poll)
    painted.disconnect()
    window.removeEventListener('storage', onStorage)
  }
}
