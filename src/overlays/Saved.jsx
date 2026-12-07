import { useEffect, useRef } from 'react'
import { SECTIONS, env, seg, store } from '../story/timeline'
import { H, INVERT, W, bloomish, duotone, offscreen, scanlines, setSeed, topo, torn } from '../paint/painters'

const SHIFTS = [0, -40, 30, -12, 60, -70, 0, 20, -30, 45, 0, -20]

/*
 * The turn. The finished world, written to memory: a pale negative with
 * dotted contour lines, torn into bands that slide and snap back into place.
 */
export function Saved() {
  const ref = useRef(null)

  useEffect(() => {
    // paint the clean frame once
    const [base, o] = offscreen()
    setSeed(5)
    bloomish(o, 0.55)
    duotone(o, INVERT, 16)
    topo(o, '#0C2B27', 0.5, 22, 1)
    scanlines(o, 0.16)

    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    let raf
    let last = -1
    const draw = () => {
      raf = requestAnimationFrame(draw)
      const p = store.progress
      const vis = env(p, SECTIONS.saved[0] - 0.004, SECTIONS.saved[1], 0.006)
      canvas.style.opacity = vis
      canvas.style.visibility = vis > 0.001 ? 'visible' : 'hidden'
      if (vis <= 0.001) return
      // a strong tear as you enter, settling to a faint tremor
      const local = seg(p, ...SECTIONS.saved)
      const amount = store.reduced ? 0.4 : 0.35 + 1.4 * Math.max(0, 1 - local * 3) + 0.25 * Math.sin(performance.now() / 90)
      const key = Math.round(amount * 40)
      if (key === last) return
      last = key
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, W, H)
      torn(ctx, base, SHIFTS.map((s, i) => s * amount * (i % 3 === 1 ? 1.3 : 1)))
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [])

  return <canvas ref={ref} className="frame" width={W} height={H} aria-hidden="true" />
}
