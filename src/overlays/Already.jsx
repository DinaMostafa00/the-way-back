import { useEffect, useRef } from 'react'
import { SECTIONS, env, seg, smooth, store } from '../story/timeline'
import { H, W, grain, offscreen, scanlines, setSeed, topo, vignette } from '../paint/painters'

/*
 * The end. Two lines of light, the way there and the way back.
 * Both read 42:00 and both are drawn at exactly the same speed.
 */
export function Already() {
  const wrap = useRef(null)
  const bg = useRef(null)
  const there = useRef(null)
  const back = useRef(null)

  useEffect(() => {
    const [, o] = offscreen()
    o.fillStyle = '#030605'
    o.fillRect(0, 0, W, H)
    setSeed(31)
    topo(o, '#2E6E68', 0.18, 26, 0.8)
    vignette(o, 0.8)
    scanlines(o, 0.25)
    grain(o, 18)
    bg.current.getContext('2d').drawImage(o.canvas, 0, 0)

    let raf
    const draw = () => {
      raf = requestAnimationFrame(draw)
      const p = store.progress
      const vis = env(p, SECTIONS.already[0], 1, 0.008)
      wrap.current.style.opacity = vis
      wrap.current.style.visibility = vis > 0.001 ? 'visible' : 'hidden'
      const grow = smooth(seg(p, 0.925, 0.955))
      there.current.style.transform = `scaleX(${grow})`
      back.current.style.transform = `scaleX(${grow})`
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div ref={wrap} className="already" aria-hidden="true">
      <canvas ref={bg} className="frame" width={W} height={H} />
      <div className="lines">
        <div className="row">
          <span className="sys">there&nbsp;&nbsp;42:00&nbsp;&nbsp;rendered</span>
          <i ref={there} className="line green" />
        </div>
        <div className="row">
          <span className="sys amber">back&nbsp;&nbsp;42:00&nbsp;&nbsp;cached</span>
          <i ref={back} className="line amber" />
        </div>
      </div>
    </div>
  )
}
