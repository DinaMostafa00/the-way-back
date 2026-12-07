# The Way Back

A short scroll story about the **return trip effect**: the way there feels long, the way back feels short, even when both take the same time.

You walk down a corridor in a simulation. On the way there, nothing exists yet. Each tile is rendered in front of you, one frame at a time. On the way back, the world is already in memory, so it plays from cache, skips frames and smears past.

The trick is in the scroll: **the way there and the way back take exactly the same amount of scrolling.** Only the pacing changes. `src/story/timeline.js` checks this at load time and throws an error if the two are ever unequal.

## Running it

```sh
npm install
npm run dev      # local dev server
npm run build    # production build in dist/
npm run preview  # serve the build
npm run lint
```

The build uses relative paths (`base: './'`), so `dist/` works from any sub-folder.

## How it works

All animation is driven by one number, the scroll progress from 0 to 1. Lenis smooths the scroll and writes the progress into a plain mutable `store`. Every animation loop reads from it directly, so React never re-renders while you scroll.

| Progress | Section | What happens |
| --- | --- | --- |
| 0 – 0.05 | Load | Darkness, one tube flickering on |
| 0.05 – 0.41 | The way there | A render seam moves ahead of you: solid in front of it, green wireframe behind it. You walk in stops and starts. |
| 0.41 – 0.49 | There | Whiteout, render complete |
| 0.49 – 0.55 | Saved | The route is written to memory, a torn negative |
| 0.55 – 0.91 | The way back | You face the wall, which streaks past as neon light |
| 0.91 – 1 | Already | Two lines, both 42:00, then the story loops |

A few techniques worth a look:

- **The render seam.** Two clipping planes (`localClippingEnabled`) split the corridor at one z value. Solid materials keep everything in front of the plane, and a green wireframe copy keeps everything behind it. See `src/three/World.jsx`.
- **The film look.** A post-processing chain: render, then bloom, then output, then a custom shader. The shader adds exposure, a green cast, soft focus, sideways motion blur, scanlines, grain and a vignette. Everything is keyframed against progress. See `src/three/Post.jsx`.
- **Width as time.** The headline font, Anybody, is variable in width. Its width narrows from 150 to 50 as the story goes on, so your own voice gets compressed on the way back.
- **Sound without files.** Hum, clicks, the arrival chord and the fast-forward whirr are all made with the Web Audio API. Sound is off until you turn it on. See `src/audio/ambient.js`.

## Project layout

```
src/
  story/timeline.js   sections, shared store, easing and keyframe helpers
  story/beats.js      every line of text, when it shows and how it is revealed
  three/World.jsx     the corridor, seam, figures, neon and camera
  three/Post.jsx      bloom and the film shader
  three/textures.js   tile and silhouette textures, drawn on canvas
  overlays/           the Saved and Already frames, and the text layer
  paint/painters.js   2D canvas helpers used by the overlays
  audio/ambient.js    generated sound
  scroll/useLenis.js  smooth scroll and progress
  quality.js          phone and reduced-motion detection
storyboard/           the approved storyboard the site was built from
```

To change the words, edit `src/story/beats.js`. Each beat has a scroll range, a position and a reveal style.

## Accessibility

- The full story is also in the page as plain text for screen readers. The visual text layer is hidden from them.
- With `prefers-reduced-motion`, scrolling is not smoothed, text appears without being revealed, and motion blur is turned off.
- On phones the type scales up, the pixel ratio is capped, and bloom renders at a lower resolution.

## Credits

Built with [Vite](https://vite.dev), [React](https://react.dev), [three.js](https://threejs.org), [React Three Fiber](https://r3f.docs.pmnd.rs) and [Lenis](https://lenis.darkroom.engineering).

Typefaces, from Google Fonts under the SIL Open Font License: [Anybody](https://fonts.google.com/specimen/Anybody), [VT323](https://fonts.google.com/specimen/VT323) and [Schibsted Grotesk](https://fonts.google.com/specimen/Schibsted+Grotesk).

## License

[MIT](LICENSE)
