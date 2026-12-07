/* Three.js objects are mutated every frame inside useFrame: that is how React Three Fiber animates. */
/* oxlint-disable react/immutability */
import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  BoxGeometry, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Fog,
  InstancedMesh, LineBasicMaterial, LineSegments, MeshBasicMaterial, Object3D, Plane, Vector3,
} from 'three'
import { BEATS, SECTIONS, env, hex, keys, lerp, seg, smooth, store } from '../story/timeline'
import { silhouetteTexture, tileTexture } from './textures'

/* the corridor: 4 m wide, 3.2 m high, 90 m long, running from z = 0 to z = -90 */
const CW = 4
const CH = 3.2
const CL = 90
const FIGURES = 6
const TUBES = 18
const TRAVEL = 84 // how far you walk before you arrive
const EYE = 1.6

/*
 * The render seam. In front of it, the world is solid. Behind it (further away)
 * the world only exists as green wireframe. On the way there the seam stays just
 * ahead of you; by the time you arrive, everything has been drawn.
 */
const solidPlane = new Plane(new Vector3(0, 0, 1), 0) // keeps z >= seam
const wirePlane = new Plane(new Vector3(0, 0, -1), 0) // keeps z <= seam

/* where you are on the way there: stop, start, stop, start (five stops) */
function outboundZ(u) {
  const n = 5
  return -TRAVEL * (u - Math.sin(2 * Math.PI * n * u) / (2 * Math.PI * n))
}

// fog = how the light falls off down the corridor
const FOG_COLOR = [
  [0, hex('#020604')], [0.045, hex('#020604')], [0.07, hex('#b9cfc2')], [0.4, hex('#c8dccf')],
  [0.45, hex('#ffffff')], [0.5, hex('#ffffff')], [0.55, hex('#03100a')], [1, hex('#03100a')],
]
const FOG_NEAR = [[0, 1], [0.045, 1], [0.07, 7], [0.4, 7], [0.45, 1], [0.5, 1], [0.55, 0.4]]
const FOG_FAR = [[0, 13], [0.045, 13], [0.07, 75], [0.4, 60], [0.45, 22], [0.5, 22], [0.55, 5.5]]
const BG = [[0, hex('#020604')], [0.06, hex('#031008')], [0.4, hex('#031008')], [0.44, hex('#e8f5ec')], [0.5, hex('#e8f5ec')], [0.55, hex('#020a05')]]

/* a seeded random generator, so the neon strips are laid out the same way every visit */
function seeded(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

// how much light the corridor has: dark until the tubes come on
const LIGHT = [[0, 0.05], [0.042, 0.05], [0.068, 0.8], [0.4, 0.8], [0.45, 1], [0.5, 1], [0.555, 0.09]]

const NEON = ['#c8ff6e', '#82f5e8', '#fffef0', '#ff5a3c', '#ffaa46', '#6ee678'].map((c) => new Color(c))

export function World() {
  const { scene, camera, gl } = useThree()

  // set up once, before the first frame: clipping, fog and every material
  const parts = useMemo(() => {
    gl.localClippingEnabled = true
    scene.fog = new Fog('#020604', 1, 13)
    scene.background = new Color('#020604')

    const clip = [solidPlane]
    const wallTex = tileTexture({ base: '#dfe9e2', tiles: 4 })
    wallTex.repeat.set(CL, CH)
    const floorTex = tileTexture({ base: '#cfd8c8', tiles: 3, grout: 'rgba(40,50,40,.3)' })
    floorTex.repeat.set(CW, CL)
    const ceilTex = tileTexture({ base: '#9aa99f', tiles: 2, grout: 'rgba(30,40,35,.4)', shade: 0.15 })
    ceilTex.repeat.set(CW, CL)
    const person = silhouetteTexture()

    return {
      wall: new MeshBasicMaterial({ map: wallTex, clippingPlanes: clip, side: DoubleSide }),
      wallDark: new MeshBasicMaterial({ map: wallTex, clippingPlanes: clip, side: DoubleSide }),
      floor: new MeshBasicMaterial({ map: floorTex, clippingPlanes: clip }),
      ceil: new MeshBasicMaterial({ map: ceilTex, clippingPlanes: clip }),
      end: new MeshBasicMaterial({ color: new Color(1.3, 1.35, 1.3), toneMapped: false, clippingPlanes: clip }),
      sign: new MeshBasicMaterial({ clippingPlanes: clip }),
      // one material per figure, so each can fade on its own
      figures: Array.from({ length: FIGURES }, () =>
        new MeshBasicMaterial({ map: person, transparent: true, alphaTest: 0.04, clippingPlanes: clip })),
    }
  }, [scene, gl])

  // fluorescent tubes on the ceiling, one every 5 m
  const tubes = useMemo(() => {
    const m = new InstancedMesh(new BoxGeometry(0.14, 0.04, 1.5), new MeshBasicMaterial({ toneMapped: false, clippingPlanes: [solidPlane] }), TUBES)
    const o = new Object3D()
    for (let i = 0; i < TUBES; i++) {
      o.position.set(0.25, CH - 0.03, -2.5 - i * 5)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      m.setColorAt(i, new Color(0, 0, 0))
    }
    return m
  }, [])

  // the wireframe twin: tile grid lines in phosphor green
  const wire = useMemo(() => {
    const v = []
    const edge = (a, b) => v.push(...a, ...b)
    // a ring every metre
    for (let z = 0; z >= -CL; z -= 1) {
      edge([-CW / 2, 0, z], [CW / 2, 0, z]); edge([CW / 2, 0, z], [CW / 2, CH, z])
      edge([CW / 2, CH, z], [-CW / 2, CH, z]); edge([-CW / 2, CH, z], [-CW / 2, 0, z])
    }
    // and lines running the length of the corridor: floor, ceiling, both walls
    const runs = [[-1, 0], [0, 0], [1, 0], [-1, CH], [0, CH], [1, CH]]
    for (const y of [0, 0.8, 1.6, 2.4, CH]) runs.push([-CW / 2, y], [CW / 2, y])
    for (const [x, y] of runs) edge([x, y, 0], [x, y, -CL])
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(v, 3))
    return new LineSegments(g, new LineBasicMaterial({ color: new Color(0.35, 1.1, 0.5), toneMapped: false, fog: false, transparent: true, clippingPlanes: [wirePlane] }))
  }, [])

  // the bright ring where the world is being drawn
  const seam = useMemo(() => {
    const g = new BufferGeometry()
    const r = [[-CW / 2, 0], [CW / 2, 0], [CW / 2, CH], [-CW / 2, CH]]
    const v = []
    r.forEach((a, i) => { const b = r[(i + 1) % 4]; v.push(a[0], a[1], 0, b[0], b[1], 0) })
    g.setAttribute('position', new Float32BufferAttribute(v, 3))
    return new LineSegments(g, new LineBasicMaterial({ color: new Color(1.2, 3, 1.5), toneMapped: false, fog: false, transparent: true }))
  }, [])

  // neon strips on the wall, only lit on the way back
  const strips = useMemo(() => {
    const n = 420
    const rand = seeded(42)
    const mat = new MeshBasicMaterial({ toneMapped: false, fog: false, transparent: true, opacity: 0 })
    const m = new InstancedMesh(new BoxGeometry(1, 1, 1), mat, n)
    const o = new Object3D()
    for (let i = 0; i < n; i++) {
      const dotted = i % 5 === 0
      o.position.set(CW / 2 - 0.03, 1.5 + rand() * 1.55, -rand() * CL)
      o.scale.set(0.01, dotted ? 0.03 : 0.008 + rand() * 0.035, dotted ? 0.05 : 1 + rand() * 7)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      const c = NEON[(rand() * NEON.length) | 0].clone().multiplyScalar(0.7 + rand() * 1.3)
      m.setColorAt(i, c)
    }
    return m
  }, [])

  const figs = useRef([])
  const tubeColor = useMemo(() => new Color(), [])

  useFrame((state) => {
    const p = store.progress
    const t = state.clock.elapsedTime

    // ---- camera ----
    const uThere = seg(p, ...SECTIONS.there)
    const uBack = seg(p, ...SECTIONS.back)
    if (p < SECTIONS.saved[0] + 0.03) {
      let z = outboundZ(uThere)
      z += -2 * smooth(seg(p, ...SECTIONS.arrive)) // drift toward the light
      camera.position.set(0, EYE + Math.sin(t * 0.6) * 0.008, z)
      camera.rotation.set(0, 0, 0)
    } else {
      // the way back: you face the wall, and it rushes past
      camera.position.set(-0.6, EYE, lerp(-TRAVEL - 2, 0, uBack))
      camera.rotation.set(0, -Math.PI / 2, 0)
    }

    // ---- light and fog ----
    scene.fog.color.setRGB(...keys(p, FOG_COLOR))
    scene.fog.near = keys(p, FOG_NEAR)
    scene.fog.far = keys(p, FOG_FAR)
    scene.background.setRGB(...keys(p, BG))

    // ---- the render seam ----
    let seamZ
    if (p < SECTIONS.load[1]) seamZ = camera.position.z - 30 // you can't see that far yet
    else if (p < SECTIONS.there[1]) seamZ = camera.position.z - (2.5 + 55 * Math.pow(uThere, 1.6))
    else seamZ = -1000 // fully drawn
    solidPlane.constant = -seamZ
    wirePlane.constant = seamZ
    seam.position.z = seamZ
    const drawing = env(p, 0.055, 0.41)
    seam.material.opacity = drawing
    wire.material.opacity = drawing
    wire.visible = seam.visible = drawing > 0.001

    // ---- light: how much the tubes light up the surfaces ----
    const lit = keys(p, LIGHT)
    for (const m of [parts.wall, parts.floor, parts.ceil]) m.color.setScalar(lit)
    parts.wallDark.color.setRGB(0.66 * lit, 0.73 * lit, 0.69 * lit) // the right wall, a little in shadow
    parts.sign.color.setRGB(0.84 * lit, 0.38 * lit, 0.17 * lit) // the warm signs

    // ---- tubes: one flickers on at the start, then the corridor lights up ----
    const on = smooth(seg(p, 0.04, 0.065))
    const flick = (Math.sin(t * 23) > 0.2 ? 1 : 0.15) * (Math.sin(t * 3.1) > -0.6 ? 1 : 0)
    for (let i = 0; i < TUBES; i++) {
      const b = i === 1 ? Math.max(on, flick * 0.9) : on
      // an unlit tube is just a dim fixture, the same tone as the ceiling
      const d = 0.45 * lit
      tubeColor.setRGB(d + 3 * b, d + 3.1 * b, d + 2.8 * b)
      tubes.setColorAt(i, tubeColor)
    }
    tubes.instanceColor.needsUpdate = true


    // the far end: a wall of light that floods in on arrival
    const glow = 1.3 + 4 * smooth(seg(p, 0.41, 0.47))
    parts.end.color.setRGB(glow, glow * 1.04, glow)

    // ---- figures ----
    const F = figs.current
    const show = (i, vis, x, z, op) => {
      const m = F[i]
      if (!m) return
      m.visible = vis > 0.001
      m.position.set(x, 0.88, z)
      m.material.opacity = vis * op
    }
    // the people keep their distance from you: you never catch up with them
    const cz = camera.position.z
    // a passer-by while things are rendering
    const rend = env(p, BEATS.rendering[0] + 0.01, BEATS.rendering[1])
    show(0, rend, -1.1 + seg(p, ...BEATS.rendering) * 0.7, cz - 5.5, 0.85)
    // someone standing far away while you wait
    show(1, env(p, BEATS.howLong[0], BEATS.howLong[1]), 0.25, cz - 8, 0.95)
    // buffering: the same person, stuck in four places, appearing one by one
    const b = seg(p, ...BEATS.buffering)
    const bufVis = env(p, BEATS.buffering[0], BEATS.buffering[1] + 0.005)
    for (let k = 0; k < 4; k++) show(2 + k, bufVis * (b * 4.2 > k ? 1 : 0), -0.55 + k * 0.28, cz - 6 - k * 2.2, 0.35 + k * 0.18)

    // ---- neon strips on the way back ----
    strips.material.opacity = smooth(seg(p, 0.55, 0.58)) * (1 - smooth(seg(p, 0.89, 0.92)))
    strips.visible = strips.material.opacity > 0.001
  })

  return (
    <>
      {/* floor, ceiling, walls, end */}
      <mesh material={parts.floor} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -CL / 2]}>
        <planeGeometry args={[CW, CL]} />
      </mesh>
      <mesh material={parts.ceil} rotation={[Math.PI / 2, 0, 0]} position={[0, CH, -CL / 2]}>
        <planeGeometry args={[CW, CL]} />
      </mesh>
      <mesh material={parts.wall} rotation={[0, Math.PI / 2, 0]} position={[-CW / 2, CH / 2, -CL / 2]}>
        <planeGeometry args={[CL, CH]} />
      </mesh>
      <mesh material={parts.wallDark} rotation={[0, -Math.PI / 2, 0]} position={[CW / 2, CH / 2, -CL / 2]}>
        <planeGeometry args={[CL, CH]} />
      </mesh>
      <mesh material={parts.end} position={[0, CH / 2, -CL]}>
        <planeGeometry args={[CW, CH]} />
      </mesh>

      {/* warm signs on the right wall */}
      {[-9, -21, -33, -45, -57, -69, -81].map((z) => (
        <mesh key={z} material={parts.sign} rotation={[0, -Math.PI / 2, 0]} position={[CW / 2 - 0.02, 1.95, z]}>
          <planeGeometry args={[0.55, 0.4]} />
        </mesh>
      ))}

      <primitive object={tubes} />
      <primitive object={wire} />
      <primitive object={seam} />
      <primitive object={strips} />

      {parts.figures.map((material, i) => (
        <mesh key={i} ref={(m) => { figs.current[i] = m }} visible={false} material={material}>
          <planeGeometry args={[0.7, 1.76]} />
        </mesh>
      ))}
    </>
  )
}
