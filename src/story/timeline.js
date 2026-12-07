/*
 * One scroll value (0–1) drives the whole story.
 * The way there and the way back take exactly the same share of the scroll.
 */
export const SECTIONS = {
  load: [0, 0.05],
  there: [0.05, 0.41], // the way there: rendered from nothing
  arrive: [0.41, 0.49],
  saved: [0.49, 0.55],
  back: [0.55, 0.91], // the way back: played from memory
  already: [0.91, 1],
}

// beats inside the way there
export const BEATS = {
  rendering: [0.05, 0.17],
  howLong: [0.17, 0.29],
  buffering: [0.29, 0.41],
}

const len = ([a, b]) => b - a
if (Math.abs(len(SECTIONS.there) - len(SECTIONS.back)) > 1e-9) {
  throw new Error('The way there and the way back must be the same length.')
}

// how tall the scroll is, in viewport heights
export const SCROLL_VH = 2000

/* shared, mutable state: read every frame, never triggers a React render */
export const store = {
  progress: 0,
  velocity: 0,
  reduced: false,
  mobile: false,
}

export const clamp01 = (v) => Math.min(1, Math.max(0, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (t) => t * t * (3 - 2 * t)
/** local progress of p inside [a, b] */
export const seg = (p, a, b) => clamp01((p - a) / (b - a))
/** 0 → 1 → 0 envelope across [a, b] with soft edges of width f */
export const env = (p, a, b, f = 0.012) => {
  const fin = a <= 0 ? 1 : smooth(seg(p, a - f, a + f))
  const fout = b >= 1 ? 1 : 1 - smooth(seg(p, b - f, b + f))
  return Math.min(fin, fout)
}

/** interpolate between keyframes: [[p, value], ...]; value is a number or an array of numbers */
export function keys(p, frames) {
  if (p <= frames[0][0]) return frames[0][1]
  for (let i = 0; i < frames.length - 1; i++) {
    const [a, va] = frames[i]
    const [b, vb] = frames[i + 1]
    if (p <= b) {
      const t = smooth(seg(p, a, b))
      return Array.isArray(va) ? va.map((v, k) => lerp(v, vb[k], t)) : lerp(va, vb, t)
    }
  }
  return frames[frames.length - 1][1]
}

export const hex = (h) => {
  const n = parseInt(h.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
