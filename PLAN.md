# The Way Back

A scroll story about why the trip there feels long and the trip back feels short.

You're inside a simulation that renders the world as you move through it. On the way there, nothing exists yet, so everything is built from scratch while you wait and it's slow. On the way back, the route is cached: it plays from memory, frames get skipped, and it feels like nothing. Both trips take 42 minutes.

**Approved storyboard:** `storyboard/index.html`

---

## Decisions

| | |
|---|---|
| Feeling | Personal, contemplative, never explained |
| Voice | Second person: "you" |
| World | A tiled, fluorescent corridor in a simulation, plus long-exposure neon on the way back |
| Look | Long-exposure film photography with a green/cyan cast, warm orange signs, ghosted figures, grain, scanlines. Inspired by the Matrix mood board: no code rain, no pills, no characters, no eyes. |
| Type | **Anybody** for your voice (width = time: 150 wide on the way there → 50 narrow on the way back). **VT323** for the machine (green, then amber after the turn). **Schibsted Grotesk** for captions. |
| Sound | Optional, generated in the browser (Web Audio), off by default |
| Ending | "reload world_02" loops to the start |
| Stack | Vite + React + React Three Fiber (Three.js), Lenis smooth scroll |
| Mobile | Supported, lighter render (lower pixel ratio, cheaper bloom) |

## Story and scroll map

Both legs take **exactly the same scroll distance (36%)**.

| Scroll | Section | What happens |
|---|---|---|
| 0–5% | Load | Dark corridor, one tube flickering on. Terminal types `load world_02`. "SOMEWHERE". |
| 5–41% | **The way there** | Camera walks the corridor in stops and starts. The world is solid only a few metres ahead; beyond that it's green wireframe that renders as you approach. Beats: Rendering → How long → Buffering (a figure stuck in four places). |
| 41–49% | There | The end wall floods with light. "THERE". Longest hold. |
| 49–55% | Saved | Pale mint negative with dotted contour lines, torn into sliding bands. "NOW / BACK". Machine text turns amber. |
| 55–91% | **The way back** | Camera turns to look at the wall and rushes back. Neon light strips streak sideways with heavy motion blur. "THE WAY BACK", "cache hit". |
| 91–100% | Already | Two lines, both 42:00, same length. "reload world_02" → loop. |

## Architecture

```
src/
  main.jsx, App.jsx, styles.css
  story/timeline.js     sections, scroll ranges, helpers, shared progress store
  story/beats.js        every text beat (copy, position, reveal style)
  scroll/useLenis.js    smooth scroll → progress (0–1)
  three/Experience.jsx  canvas, camera rig, fog, render loop
  three/Corridor.jsx    tiled tunnel, tubes, signs, wireframe twin (clipping seam)
  three/Figures.jsx     ghost silhouettes
  three/Streaks.jsx     neon light strips for the way back
  three/post.js         composer: bloom + film grade (cast, gamma, scanlines, grain, vignette, sideways blur, exposure)
  three/textures.js     canvas-generated tile, silhouette and grid textures
  overlays/Saved.jsx    the pale contour "negative" frame with tearing
  overlays/Already.jsx  the two 42:00 lines
  overlays/TextLayer.jsx  big words / machine text / captions, driven by progress
  audio/ambient.js      hum + clicks, tempo by section
  hooks/useQuality.js   mobile + reduced-motion detection
```

One `progress` value (0–1) drives everything. There are no React re-renders per frame: Three.js reads it in `useFrame`, and the text layer reads it in one `requestAnimationFrame` loop.

## Verification
- `npm run build` passes; `npm run dev` runs without console errors
- Playwright screenshots at each section, desktop 1440×900 and mobile 390×844
- Equal leg lengths asserted in `timeline.js`
- Reduced motion: no blur, no tearing, text appears instantly
