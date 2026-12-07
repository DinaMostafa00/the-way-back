import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { NoToneMapping } from 'three'
import { SCROLL_VH, store } from './story/timeline'
import { beats } from './story/beats'
import { useLenis } from './scroll/useLenis'
import { detectQuality } from './quality'
import { World } from './three/World'
import { Post } from './three/Post'
import { TextLayer } from './overlays/TextLayer'
import { Saved } from './overlays/Saved'
import { Already } from './overlays/Already'
import { setSound } from './audio/ambient'

export default function App() {
  const quality = useMemo(() => detectQuality(), [])
  const lenis = useLenis()
  const fader = useRef(null)
  const [sound, setSoundOn] = useState(false)

  // the loop: after the last line has typed, wait, fade out, start again at 7:40
  useEffect(() => {
    let wait = null // waiting at the end before fading out
    let fade = null // the fade to black, then the jump to the start
    let raf
    const restart = () => {
      lenis.current?.scrollTo(0, { immediate: true, force: true })
      store.progress = 0
      fader.current.style.opacity = 0
      wait = null
      fade = null
    }
    const watch = () => {
      raf = requestAnimationFrame(watch)
      if (store.progress >= 0.998 && !wait) {
        wait = setTimeout(() => {
          fader.current.style.opacity = 1
          fade = setTimeout(restart, 700)
        }, 2600)
      } else if (store.progress < 0.99 && wait && !fade) {
        // scrolled back up before the fade: stay
        clearTimeout(wait)
        wait = null
      }
    }
    watch()
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(wait)
      clearTimeout(fade)
    }
  }, [lenis])

  const toggleSound = () => {
    const next = !sound
    setSoundOn(next)
    setSound(next)
  }

  return (
    <>
      <div className="scene" aria-hidden="true">
        <Canvas
          dpr={quality.dpr}
          camera={{ fov: quality.fov, near: 0.05, far: 200, position: [0, 1.6, 0] }}
          gl={{ antialias: false, powerPreference: 'high-performance', toneMapping: NoToneMapping }}
        >
          <World />
          <Post />
        </Canvas>
      </div>

      <Saved />
      <Already />
      <TextLayer />
      <div ref={fader} className="fader" aria-hidden="true" />

      <button className="sound" type="button" onClick={toggleSound} aria-pressed={sound}>
        sound {sound ? 'on' : 'off'}
      </button>

      {/* the whole story as plain text, for screen readers */}
      <main className="sr-only">
        <h1>The way back</h1>
        {beats.filter((b) => b.kind !== 'panel' && b.id !== 'hint').map((b) => <p key={b.id}>{b.lines.join(' ')}</p>)}
      </main>

      <div style={{ height: `${SCROLL_VH}vh` }} />
    </>
  )
}
