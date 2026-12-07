import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

/* worn ceramic tiles: one texture = 1 × 1 metre, `tiles` tiles across */
export function tileTexture({ base = '#dfe9e2', grout = 'rgba(40,60,52,.35)', tiles = 4, shade = 0, size = 512 } = {}) {
  const [c, x] = canvas(size, size)
  x.fillStyle = base
  x.fillRect(0, 0, size, size)
  const t = size / tiles
  for (let j = 0; j < tiles; j++) {
    for (let i = 0; i < tiles; i++) {
      // each tile slightly different, with a soft sheen
      const v = (Math.random() - 0.5) * 10
      x.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 255})`
      x.fillRect(i * t, j * t, t, t)
      const g = x.createLinearGradient(i * t, j * t, i * t + t, j * t + t)
      g.addColorStop(0, 'rgba(255,255,255,.035)')
      g.addColorStop(1, 'rgba(0,0,0,.06)')
      x.fillStyle = g
      x.fillRect(i * t, j * t, t, t)
    }
  }
  // grime
  for (let k = 0; k < 900; k++) {
    x.fillStyle = `rgba(30,40,30,${Math.random() * 0.04})`
    x.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 10, 1 + Math.random() * 3)
  }
  if (shade) {
    const g = x.createLinearGradient(0, 0, 0, size)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, `rgba(0,0,0,${shade})`)
    x.fillStyle = g
    x.fillRect(0, 0, size, size)
  }
  // grout lines
  x.strokeStyle = grout
  x.lineWidth = 3
  for (let i = 0; i <= tiles; i++) {
    x.beginPath(); x.moveTo(i * t, 0); x.lineTo(i * t, size); x.stroke()
    x.beginPath(); x.moveTo(0, i * t); x.lineTo(size, i * t); x.stroke()
  }
  const tex = new CanvasTexture(c)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/* a person, out of focus: dark, soft-edged, no detail */
export function silhouetteTexture() {
  const w = 256
  const h = 640
  const [c, x] = canvas(w, h)
  x.filter = 'blur(9px)'
  x.fillStyle = 'rgba(12,18,15,.95)'
  x.beginPath(); x.ellipse(w / 2, 70, 34, 42, 0, 0, Math.PI * 2); x.fill()
  x.beginPath(); x.roundRect(w / 2 - 62, 120, 124, 260, 40); x.fill()
  x.fillRect(w / 2 - 48, 360, 38, 250)
  x.fillRect(w / 2 + 10, 360, 38, 250)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}
