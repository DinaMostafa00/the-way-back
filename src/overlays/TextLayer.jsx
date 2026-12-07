import { useEffect, useRef } from 'react'
import { beats } from '../story/beats'
import { env, keys, seg, store } from '../story/timeline'

// the width of your voice follows time: wide on the way there, narrow on the way back
const WIDTH = [[0, 150], [0.4, 140], [0.45, 100], [0.49, 100], [0.53, 85], [0.56, 50], [1, 50]]

// every character in its own span, so it can be revealed on its own (spaces kept as non-breaking spaces)
const chars = (s) => [...s].map((c, i) => <span key={i} className="ch">{c === ' ' ? '\u00A0' : c}</span>)

// how many frames the way back skips, by the time you are home
const SKIPPED_FRAMES = 1198

function Beat({ b, register }) {
  const style = { ...b.at }
  if (b.size) style['--s'] = b.size
  if (b.kp) style['--kp'] = b.kp
  if (b.lh) style.lineHeight = b.lh
  if (b.w) style['--w'] = b.w
  if (b.align) style.textAlign = b.align
  const cls = ['t', b.kind, b.ink && 'ink', b.amber && 'amber', b.smear && 'smear', b.gone && 'gone',
    b.center && 'center', b.dim && 'dim', b.boxed && 'boxed'].filter(Boolean).join(' ')
  const perChar = b.reveal === 'letters' || b.reveal === 'type'

  if (b.kind === 'panel') {
    return (
      <div ref={(el) => register(b, el)} data-id={b.id} className={cls} style={style}>
        {b.lines.map((l, i) => <span key={i} className="line">{l}</span>)}
        <span className="bar"><i /></span>
      </div>
    )
  }

  return (
    <div ref={(el) => register(b, el)} data-id={b.id} className={cls} style={style}>
      {b.lines.map((l, i) => (
        <span key={i} className="line" style={b.indent ? { paddingLeft: `${b.indent[i]}cqw` } : undefined}>
          {perChar ? chars(l) : l}
          {b.cursor && i === b.lines.length - 1 && <span className="cursor" />}
        </span>
      ))}
      {b.reveal === 'counter' && <span className="line skipped" />}
    </div>
  )
}

export function TextLayer() {
  const nodes = useRef(new Map())
  const root = useRef(null)

  const register = (b, el) => {
    if (!el) return
    nodes.current.set(b.id, {
      b,
      el,
      chars: [...el.querySelectorAll('.ch')],
      lines: [...el.querySelectorAll('.line')],
      bar: el.querySelector('.bar i'),
      skipped: el.querySelector('.skipped'),
      last: -1,
    })
  }

  useEffect(() => {
    let raf
    const start = performance.now()
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const p = store.progress
      root.current.style.setProperty('--w', keys(p, WIDTH).toFixed(1))

      for (const n of nodes.current.values()) {
        const { b, el } = n
        const [a, z] = b.range
        const vis = env(p, a, z)
        if (vis <= 0.001) {
          if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'
          continue
        }
        el.style.visibility = 'visible'
        el.style.opacity = vis
        if (b.fadeLast) n.lines[n.lines.length - 1].style.opacity = b.fadeLast

        let t = store.reduced ? 1 : seg(p, a, a + (b.span || 0.01))
        // the opening types itself out as soon as the page loads
        if (a === 0) t = Math.max(t, Math.min(1, (performance.now() - start - 400) / 2200))
        if (b.reveal === 'letters' || b.reveal === 'type') {
          const count = Math.ceil(t * n.chars.length)
          if (count !== n.last) {
            // typed text takes no room until it is typed, so the cursor follows it
            if (b.reveal === 'type') n.chars.forEach((c, i) => { c.style.display = i < count ? '' : 'none' })
            else n.chars.forEach((c, i) => { c.style.opacity = i < count ? 1 : 0 })
            n.last = count
          }
        } else if (b.reveal === 'lines') {
          const count = Math.ceil(t * n.lines.length)
          if (count !== n.last) {
            n.lines.forEach((l, i) => { l.style.opacity = i < count ? (b.fadeLast && i === n.lines.length - 1 ? b.fadeLast : 1) : 0 })
            n.last = count
          }
        } else if (b.reveal === 'bar') {
          n.bar.style.transform = `scaleX(${Math.min(1, 0.08 + t * 0.92)})`
        } else if (b.reveal === 'counter') {
          const local = seg(p, a, z)
          const hits = Math.min(3, Math.floor(local * 40) + 1)
          n.lines.forEach((l, i) => { if (!l.classList.contains('skipped')) l.style.opacity = i < hits ? 1 : 0 })
          const skipped = Math.round(local * SKIPPED_FRAMES)
          if (skipped !== n.last) {
            n.skipped.textContent = `skipped ${skipped.toLocaleString('en-US')} frames`
            n.last = skipped
          }
        }
      }
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div ref={root} className="stage" aria-hidden="true">
      {beats.map((b) => <Beat key={b.id} b={b} register={register} />)}
    </div>
  )
}
