/* 2D canvas painting helpers for the "Saved" and "Already" frames (ported from the storyboard). */
export const W = 1600
export const H = 900

let seed = 11
export const setSeed = (s) => { seed = s }
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

export function offscreen(w = W, h = H) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d', { willReadFrequently: true })]
}

function lut(stops) {
  const t = new Uint8ClampedArray(768)
  for (let i = 0; i < 256; i++) {
    const v = i / 255
    let k = 0
    while (k < stops.length - 2 && v > stops[k + 1][0]) k++
    const [a, ar, ag, ab] = stops[k]
    const [b, br, bg, bb] = stops[k + 1]
    const f = Math.min(1, Math.max(0, (v - a) / (b - a)))
    t[i * 3] = ar + (br - ar) * f
    t[i * 3 + 1] = ag + (bg - ag) * f
    t[i * 3 + 2] = ab + (bb - ab) * f
  }
  return t
}
/* brightness → pale mint (dark areas) … deep teal (bright areas): a negative */
export const INVERT = lut([[0, 226, 241, 229], [0.5, 120, 180, 150], [1, 6, 22, 18]])

export function duotone(ctx, L, grainAmt = 16, w = W, h = H) {
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const l = Math.min(255, Math.max(0, d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 + (Math.random() - 0.5) * grainAmt)) | 0
    d[i] = L[l * 3]
    d[i + 1] = L[l * 3 + 1]
    d[i + 2] = L[l * 3 + 2]
  }
  ctx.putImageData(img, 0, 0)
}

/* a soft, petal-like mass of light */
export function bloomish(o, v = 0.55, w = W, h = H) {
  o.fillStyle = '#000'
  o.fillRect(0, 0, w, h)
  o.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + rnd() * 0.4
    const l = Math.min(w, h) * (0.25 + rnd() * 0.25)
    o.save()
    o.translate(w / 2 + Math.cos(a) * l * 0.6, h / 2 + Math.sin(a) * l * 0.6)
    o.rotate(a)
    o.scale(1, 0.38)
    o.filter = 'blur(10px)'
    const g = o.createRadialGradient(0, 0, 0, 0, 0, l)
    g.addColorStop(0, `rgba(255,255,255,${v})`)
    g.addColorStop(1, 'rgba(255,255,255,0)')
    o.fillStyle = g
    o.beginPath()
    o.arc(0, 0, l, 0, Math.PI * 2)
    o.fill()
    o.restore()
  }
  o.globalCompositeOperation = 'source-over'
}

/* dotted contour lines, like a fingerprint or a terrain map */
export function topo(ctx, col, a = 0.55, spacing = 22, amp = 1, w = W, h = H) {
  ctx.save()
  ctx.strokeStyle = col
  ctx.globalAlpha = a
  ctx.lineWidth = 2
  ctx.setLineDash([3, 4])
  const p1 = rnd() * 9
  const p2 = rnd() * 9
  for (let i = -6; i < h / spacing + 6; i++) {
    ctx.beginPath()
    for (let x = -20; x <= w + 20; x += 10) {
      const y0 = i * spacing
      const y = y0 + amp * (46 * Math.sin(x * 0.0042 + i * 0.32 + p1) + 28 * Math.sin(x * 0.011 - i * 0.19 + p2) + 22 * Math.sin((x * 0.006 + y0 * 0.012) * 2.1))
      if (x < -10) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  ctx.restore()
}

export function scanlines(ctx, a = 0.18, gap = 3, w = W, h = H) {
  ctx.save()
  ctx.fillStyle = `rgba(0,0,0,${a})`
  for (let y = 0; y < h; y += gap) ctx.fillRect(0, y, w, 1)
  ctx.restore()
}

export function grain(ctx, amt = 18, w = W, h = H) {
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * amt
    d[i] += n
    d[i + 1] += n
    d[i + 2] += n
  }
  ctx.putImageData(img, 0, 0)
}

export function vignette(ctx, s = 0.7, w = W, h = H) {
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.75)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(1, `rgba(0,0,0,${s})`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

/* draw an image in horizontal bands, each shifted sideways: a tear */
export function torn(ctx, img, shifts, w = W) {
  const bh = img.height / shifts.length
  shifts.forEach((s, i) => ctx.drawImage(img, 0, i * bh, w, bh, s, i * bh, w, bh))
}
