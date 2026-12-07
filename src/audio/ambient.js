import { SECTIONS, env, store } from '../story/timeline'

/*
 * All sound is generated here, no audio files.
 *  hum     a CRT / fan hum that is always there
 *  clicks  one soft click per "frame rendered" on the way there
 *  tone    a clear chord when you arrive
 *  whirr   a fast-forward hiss on the way back, louder the faster you scroll
 *  tear    a burst of data noise at the turn
 */
let ctx = null
let nodes = null
let raf = 0
let lastStep = -1 // the last "frame rendered" click
let tore = false // the tear has sounded for this visit to the turn
let reloaded = false // the reload key has sounded

function noiseBuffer(ac, seconds = 2) {
  const b = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return b
}

function loopNoise(ac, buffer) {
  const s = ac.createBufferSource()
  s.buffer = buffer
  s.loop = true
  s.start()
  return s
}

function build() {
  ctx = new AudioContext()
  const out = ctx.createGain()
  out.gain.value = 0
  out.connect(ctx.destination)
  const noise = noiseBuffer(ctx)

  // hum: mains hum plus a filtered fan
  const hum = ctx.createGain()
  hum.gain.value = 0.05
  hum.connect(out)
  for (const [f, g] of [[55, 0.6], [110, 0.25], [165, 0.08]]) {
    const o = ctx.createOscillator()
    o.frequency.value = f
    const gg = ctx.createGain()
    gg.gain.value = g
    o.connect(gg).connect(hum)
    o.start()
  }
  const fan = ctx.createBiquadFilter()
  fan.type = 'bandpass'
  fan.frequency.value = 700
  fan.Q.value = 0.8
  const fanGain = ctx.createGain()
  fanGain.gain.value = 0.25
  loopNoise(ctx, noise).connect(fan).connect(fanGain).connect(hum)

  // arrival chord
  const tone = ctx.createGain()
  tone.gain.value = 0
  tone.connect(out)
  for (const f of [329.6, 493.9, 659.3]) {
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.value = f
    const gg = ctx.createGain()
    gg.gain.value = 0.2
    o.connect(gg).connect(tone)
    o.start()
  }

  // fast-forward whirr
  const whirrFilter = ctx.createBiquadFilter()
  whirrFilter.type = 'bandpass'
  whirrFilter.frequency.value = 2400
  whirrFilter.Q.value = 0.6
  const whirr = ctx.createGain()
  whirr.gain.value = 0
  loopNoise(ctx, noise).connect(whirrFilter).connect(whirr).connect(out)

  nodes = { out, tone, whirr, whirrFilter, noise }
}

function click(gain = 0.12, length = 0.018, freq = 3200) {
  const s = ctx.createBufferSource()
  s.buffer = nodes.noise
  const f = ctx.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = freq
  const g = ctx.createGain()
  const now = ctx.currentTime
  g.gain.setValueAtTime(gain, now)
  g.gain.exponentialRampToValueAtTime(0.0001, now + length)
  s.connect(f).connect(g).connect(nodes.out)
  s.start(now, Math.random())
  s.stop(now + length + 0.02)
}

function update() {
  raf = requestAnimationFrame(update)
  const p = store.progress
  const now = ctx.currentTime
  const speed = Math.min(1, Math.abs(store.velocity) / 30)

  nodes.tone.gain.setTargetAtTime(env(p, 0.43, 0.49) * 0.05, now, 0.3)
  const back = env(p, ...SECTIONS.back)
  nodes.whirr.gain.setTargetAtTime(back * (0.03 + 0.12 * speed), now, 0.08)
  nodes.whirrFilter.frequency.setTargetAtTime(1800 + 2600 * speed, now, 0.1)

  // the way there: one click per rendered frame (every 0.6% of scroll)
  if (p > SECTIONS.load[0] && p < SECTIONS.there[1]) {
    const step = Math.floor(p / 0.006)
    if (step !== lastStep) { click(); lastStep = step }
  }
  // the turn: one tear of data noise
  const inSaved = p > SECTIONS.saved[0] && p < SECTIONS.saved[0] + 0.02
  if (inSaved && !tore) { click(0.25, 0.35, 900); tore = true }
  if (!inSaved) tore = false
  // one key click when the reload line starts typing
  const atReload = p > 0.96 && p < 0.97
  if (atReload && !reloaded) { click(0.2, 0.03, 1800); reloaded = true }
  if (!atReload) reloaded = false
}

export async function setSound(on) {
  if (on) {
    if (!ctx) build()
    await ctx.resume()
    nodes.out.gain.setTargetAtTime(1, ctx.currentTime, 0.4)
    cancelAnimationFrame(raf)
    update()
  } else if (ctx) {
    nodes.out.gain.setTargetAtTime(0, ctx.currentTime, 0.2)
    cancelAnimationFrame(raf)
  }
}
