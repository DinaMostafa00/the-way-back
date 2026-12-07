import { store } from './story/timeline'

/* Decide once, before anything renders: phone or not, and does the reader want less motion. */
export function detectQuality() {
  const mq = (q) => window.matchMedia(q).matches
  store.mobile = mq('(max-width: 760px)') || mq('(pointer: coarse)')
  store.reduced = mq('(prefers-reduced-motion: reduce)')
  return {
    dpr: store.mobile ? [1, 1.25] : [1, 1.75],
    fov: mq('(max-aspect-ratio: 1/1)') ? 78 : 60,
  }
}
