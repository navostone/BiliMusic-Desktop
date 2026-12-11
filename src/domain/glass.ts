export const GLASS_KEY = 'bilimusic-glass'
export const GLASS_LEGACY_KEY = 'bilimusic-glass-preview'
export const GLASS_DEFAULT = false

/** 读取玻璃质感的存储值；缺省与无法识别时回落到 fallback（旧键默认开启，新键默认关闭）。 */
export function parseGlass(value: string | null | undefined, fallback = GLASS_DEFAULT): boolean {
  if (value === null || value === undefined) return fallback
  const normalized = value.trim().toLowerCase()
  if (normalized === '1' || normalized === 'on' || normalized === 'true') return true
  if (normalized === '0' || normalized === 'off' || normalized === 'false') return false
  return fallback
}
