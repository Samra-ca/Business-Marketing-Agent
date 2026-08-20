function hexToRgb(hex) {
  const m = hex.replace('#', '')
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m
  const n = parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToHex(r, g, b) {
  const c = [r, g, b]
    .map((v) => Math.round(Math.max(0, Math.min(255, v))))
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')
  return `#${c}`
}

function mix(hex, target, amount) {
  const a = hexToRgb(hex)
  const b = hexToRgb(target === 'white' ? '#ffffff' : '#000000')
  return rgbToHex(
    a[0] + (b[0] - a[0]) * amount,
    a[1] + (b[1] - a[1]) * amount,
    a[2] + (b[2] - a[2]) * amount,
  )
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255)
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

export function applyAccent(hex, fontSize) {
  const accent = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#4d41df'
  const onPrimary = luminance(accent) > 0.5 ? '#1c1b1f' : '#ffffff'
  const size = /^\d+px$/.test(fontSize || '') ? fontSize : '14px'
  const px = parseInt(size, 10)
  const zoom = (px / 14).toFixed(2)
  const root = document.documentElement
  root.style.setProperty('--primary', accent)
  root.style.setProperty('--primary-container', mix(accent, 'white', 0.18))
  root.style.setProperty('--on-primary', onPrimary)
  root.style.setProperty('--on-primary-container', accent)
  root.style.setProperty('--primary-fixed', mix(accent, 'white', 0.82))
  root.style.setProperty('--primary-fixed-dim', mix(accent, 'white', 0.58))
  root.style.setProperty('--on-primary-fixed-variant', mix(accent, 'black', 0.22))
  root.style.setProperty('--font-size-base', size)
  root.style.setProperty('--font-zoom', zoom)
  return accent
}