import { useEffect, useRef } from 'react'
import Lenis from 'lenis'
import { store } from '../story/timeline'

/* Smooth scrolling that writes one number, store.progress (0–1). */
export function useLenis() {
  const lenis = useRef(null)

  useEffect(() => {
    const l = new Lenis({ lerp: store.reduced ? 1 : 0.075, smoothWheel: !store.reduced, wheelMultiplier: 0.9 })
    lenis.current = l
    const sync = () => {
      store.progress = l.limit > 0 ? Math.min(1, Math.max(0, l.scroll / l.limit)) : 0
      store.velocity = l.velocity
    }
    l.on('scroll', sync)
    let raf
    const loop = (time) => {
      l.raf(time)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    sync()
    return () => {
      cancelAnimationFrame(raf)
      l.destroy()
    }
  }, [])

  return lenis
}
