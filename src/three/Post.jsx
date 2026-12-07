/* oxlint-disable react/immutability */
import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector2, Vector3 } from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { keys, store } from '../story/timeline'

/*
 * The film grade: everything that makes it look like a long-exposure photograph
 * rather than a 3D render. Runs last, in display colour space.
 */
const FilmShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uExposure: { value: 1 },
    uGamma: { value: 1.35 },
    uCast: { value: new Vector3(0.82, 1.02, 0.88) },
    uLift: { value: new Vector3(0.015, 0.045, 0.035) },
    uSoft: { value: new Vector2(0, 0) }, // soft focus: one texel step, scaled
    uBlur: { value: 0 }, // sideways motion blur, as a fraction of the screen width
    uScan: { value: 0.14 },
    uGrain: { value: 0.09 },
    uVignette: { value: 0.9 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime, uExposure, uGamma, uBlur, uScan, uGrain, uVignette;
    uniform vec3 uCast, uLift;
    uniform vec2 uSoft;
    varying vec2 vUv;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

    void main() {
      vec3 c;
      if (uBlur > 0.0001) {
        // a long exposure: smear sideways, weighted to the trailing edge
        vec3 acc = vec3(0.0);
        float tot = 0.0;
        for (int i = 0; i < 24; i++) {
          float f = float(i) / 23.0;
          float w = 1.0 - f * 0.7;
          acc += texture2D(tDiffuse, vUv + vec2((f - 0.25) * uBlur, 0.0)).rgb * w;
          tot += w;
        }
        c = acc / tot;
      } else {
        // a slightly soft lens, like the storyboard
        c = texture2D(tDiffuse, vUv).rgb * 0.36;
        c += texture2D(tDiffuse, vUv + vec2(uSoft.x, 0.0)).rgb * 0.16;
        c += texture2D(tDiffuse, vUv - vec2(uSoft.x, 0.0)).rgb * 0.16;
        c += texture2D(tDiffuse, vUv + vec2(0.0, uSoft.y)).rgb * 0.16;
        c += texture2D(tDiffuse, vUv - vec2(0.0, uSoft.y)).rgb * 0.16;
      }
      c *= uExposure;
      c = pow(max(c, 0.0), vec3(uGamma));
      c = c * uCast + uLift;
      vec2 d = vUv - 0.5;
      c *= 1.0 - uVignette * dot(d, d) * 1.6;
      c *= 1.0 - uScan * step(0.5, fract(gl_FragCoord.y / 3.0));
      c += (hash(gl_FragCoord.xy + fract(uTime * 7.13) * 100.0) - 0.5) * uGrain;
      gl_FragColor = vec4(c, 1.0);
    }
  `,
}

// how the grade changes through the story
const EXPOSURE = [[0, 0.85], [0.05, 1], [0.4, 1.05], [0.45, 1.75], [0.49, 1.85], [0.55, 0.85], [0.91, 0.85]]
const BLOOM = [[0, 0.7], [0.4, 0.6], [0.45, 1.2], [0.5, 1.2], [0.55, 0.75], [0.91, 0.75]]
// bright only bleeds where it is really bright: the tubes, the end wall, the neon
const THRESHOLD = [[0, 0.72], [0.06, 0.86], [0.4, 0.86], [0.44, 0.7], [0.5, 0.7], [0.56, 0.82]]
const BLUR = [[0.55, 0], [0.58, 0.045], [0.87, 0.045], [0.91, 0]]

export function Post() {
  const { gl, scene, camera, size } = useThree()

  const [composer, film, bloom] = useMemo(() => {
    const c = new EffectComposer(gl)
    c.addPass(new RenderPass(scene, camera))
    const b = new UnrealBloomPass(new Vector2(256, 256), 0.7, 0.55, 0.72)
    c.addPass(b)
    c.addPass(new OutputPass())
    const f = new ShaderPass(FilmShader)
    c.addPass(f)
    return [c, f, b]
  }, [gl, scene, camera])

  useEffect(() => {
    composer.setPixelRatio(gl.getPixelRatio())
    composer.setSize(size.width, size.height)
    film.uniforms.uSoft.value.set(1.6 / size.width, 1.6 / size.height)
    // the bloom is soft anyway: render it at lower resolution on phones
    if (store.mobile) bloom.setSize(size.width / 3, size.height / 3)
  }, [composer, bloom, film, gl, size])

  useEffect(() => () => composer.dispose(), [composer])

  useFrame((state, dt) => {
    const p = store.progress
    const u = film.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uExposure.value = keys(p, EXPOSURE)
    // a little extra smear when you scroll fast on the way back
    const speed = Math.min(1, Math.abs(store.velocity) / 40)
    u.uBlur.value = store.reduced ? 0 : keys(p, BLUR) * (0.75 + 0.5 * speed)
    bloom.strength = keys(p, BLOOM)
    bloom.threshold = keys(p, THRESHOLD)
    composer.render(dt)
  }, 1)

  return null
}
