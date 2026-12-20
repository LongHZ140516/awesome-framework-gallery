import type { Item } from './gallery'

// Match in Oklab so distances reflect lightness as well as hue and chroma.
function lab(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const l = Math.cbrt(0.412221 * r + 0.536333 * g + 0.051446 * b)
  const m = Math.cbrt(0.211903 * r + 0.6807 * g + 0.107397 * b)
  const s = Math.cbrt(0.088302 * r + 0.281719 * g + 0.629979 * b)
  return [
    0.210454 * l + 0.793618 * m - 0.004072 * s,
    1.977998 * l - 2.428592 * m + 0.450594 * s,
    0.025904 * l + 0.782772 * m - 0.808676 * s,
  ]
}
export const validColor = (str: string) => /^#[a-f0-9]{6}$/i.test(str)
export function colorMatches(items: Item[], color: string) {
  const [l, a, b] = lab(color)
  const chroma = Math.hypot(a, b)
  const tolerance = 0.065 + Math.min(0.065, Math.max(0, chroma - 0.15) * 0.55)
  const matches = new Map<string, { hex: string; distance: number }>()
  for (const item of items) {
    let best = { hex: '', distance: Infinity }
    for (const [i, hex] of item.palette.entries()) {
      const [x, y, z] = lab(hex)
      const delta = Math.hypot(0.72 * (l - x), a - y, b - z)
      if (delta > tolerance) continue
      // A large matching region ranks ahead of a near match in a tiny annotation.
      const weight = Math.min(1, Math.sqrt((item.coverage?.[i] || 0) / 120))
      const distance = delta + (delta < 0.001 ? 0 : 0.046 * (1 - weight))
      if (distance < best.distance) best = { hex, distance }
    }
    if (best.hex) matches.set(item.id, best)
  }
  return matches
}
