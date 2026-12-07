/*
 * Every piece of text in the story.
 *
 *  kind    big  = your voice (Anybody, its width follows time)
 *          sys  = the machine (VT323)
 *          cap  = small captions (Schibsted Grotesk)
 *  range   [from, to] in scroll progress; the beat fades in and out at the edges
 *  reveal  letters | type | words | lines | fade
 *  span    how much scroll the reveal takes
 *  at      CSS position, in % of the screen
 *  size    font size in cqw (1cqw = 1% of the screen width)
 */
export const beats = [
  // ---------- load ----------
  { id: 'load-sys', kind: 'sys', range: [0, 0.05], reveal: 'type', span: 0.02,
    lines: ['> load world_02', '> destination: not yet rendered', '> you are here'], cursor: true,
    at: { left: '5.4%', top: '8%' } },
  { id: 'load-big', kind: 'big', range: [0, 0.05], reveal: 'letters', span: 0.025, size: 12, kp: 1.45,
    lines: ['Some', 'where'], at: { left: '5%', top: '34%' } },
  { id: 'load-cap', kind: 'cap', range: [0, 0.05], reveal: 'fade',
    lines: ['There’s a place you’re going.', 'Nothing there has been drawn yet.'], at: { left: '5.4%', bottom: '9%' } },
  { id: 'load-clock', kind: 'sys', range: [0, 0.05], reveal: 'fade',
    lines: ['07:40:00'], at: { right: '5%', bottom: '9%' }, align: 'right' },
  { id: 'hint', kind: 'sys', range: [0, 0.008], reveal: 'fade', dim: true,
    lines: ['scroll'], at: { left: '50%', bottom: '11%' }, center: true },

  // ---------- the way there: rendering ----------
  { id: 'render-big', kind: 'big', range: [0.06, 0.17], reveal: 'letters', span: 0.03, size: 6.6,
    lines: ['All of it', 'is new'], fadeLast: 0.55, at: { left: '5%', top: '62%' } },
  { id: 'render-frames', kind: 'sys', range: [0.06, 0.17], reveal: 'lines', span: 0.09,
    lines: ['frame 0001 rendered', 'frame 0002 rendered', 'frame 0003 rendered'], at: { right: '5%', top: '6%' }, align: 'right' },
  { id: 'render-panel', kind: 'panel', range: [0.07, 0.17], reveal: 'bar', span: 0.1,
    lines: ['RENDER  corridor_014', 'new geometry', 'no cache found'], at: { right: '5%', bottom: '10%' } },
  { id: 'render-cap', kind: 'cap', range: [0.08, 0.17], reveal: 'fade',
    lines: ['You watch each thing being made.'], at: { left: '5.4%', bottom: '6%' } },

  // ---------- the way there: how long ----------
  { id: 'long-big', kind: 'big', range: [0.18, 0.29], reveal: 'lines', span: 0.08, size: 5.6, lh: 0.98,
    lines: ['How', 'long', 'has it', 'been?'], indent: [0, 5, 2, 8], at: { left: '5%', top: '11%' } },
  { id: 'long-clock', kind: 'sys', range: [0.19, 0.29], reveal: 'lines', span: 0.07, cursor: true,
    lines: ['07:41:12', '07:41:13', '07:41:13'], at: { left: '5.4%', bottom: '16%' } },
  { id: 'long-cap', kind: 'cap', range: [0.2, 0.29], reveal: 'fade',
    lines: ['You stop to wonder.', 'Wondering takes a while.'], at: { left: '5.4%', bottom: '7%' } },

  // ---------- the way there: buffering ----------
  { id: 'still-big', kind: 'big', range: [0.3, 0.41], reveal: 'letters', span: 0.04, size: 15,
    lines: ['Still'], at: { left: '4%', bottom: '5%' } },
  { id: 'still-sys', kind: 'sys', range: [0.3, 0.41], reveal: 'lines', span: 0.08, cursor: true,
    lines: ['buffering', 'buffering', 'buffering'], at: { right: '5%', top: '7%' }, align: 'right' },
  { id: 'still-cap', kind: 'cap', range: [0.31, 0.41], reveal: 'fade',
    lines: ['Still walking. Still not there.'], at: { right: '5%', top: '21%' }, align: 'right' },

  // ---------- there ----------
  { id: 'there-big', kind: 'big', range: [0.425, 0.49], reveal: 'letters', span: 0.02, size: 20, kp: 1.5, ink: true,
    lines: ['There'], at: { left: '50%', top: '28%' }, center: true },
  { id: 'there-sys', kind: 'sys', range: [0.43, 0.49], reveal: 'type', span: 0.01, ink: true,
    lines: ['render complete', '100%'], at: { left: '5.4%', bottom: '9%' } },
  { id: 'there-cap', kind: 'cap', range: [0.435, 0.49], reveal: 'fade', ink: true,
    lines: ['Fully drawn now.', 'Exactly as you imagined it.'], at: { right: '5%', bottom: '9%' }, align: 'right' },

  // ---------- saved: the turn ----------
  { id: 'saved-now', kind: 'big', range: [0.495, 0.55], reveal: 'fade', size: 16, ink: true, w: 85,
    lines: ['Now'], at: { left: '5%', top: '7%' } },
  { id: 'saved-back', kind: 'big', range: [0.505, 0.55], reveal: 'fade', size: 16, ink: true, w: 85,
    lines: ['back'], at: { right: '5%', top: '37%' }, align: 'right' },
  { id: 'saved-sys', kind: 'sys', range: [0.5, 0.55], reveal: 'type', span: 0.02, amber: true, boxed: true,
    lines: ['writing route to memory', 'cache saved'], at: { left: '5.4%', bottom: '9%' } },

  // ---------- the way back ----------
  { id: 'back-big', kind: 'big', range: [0.56, 0.72], reveal: 'fade', size: 30, kp: 1.7, smear: true,
    lines: ['The way back'], at: { left: '4%', top: '39%' } },
  { id: 'back-sys', kind: 'sys', range: [0.56, 0.9], reveal: 'counter', amber: true,
    lines: ['cache hit', 'cache hit', 'cache hit'], at: { right: '5%', top: '7%' }, align: 'right' },
  { id: 'back-cap', kind: 'cap', range: [0.6, 0.78], reveal: 'fade',
    lines: ['You’ve seen all of this.', 'It plays itself.'], at: { left: '5.4%', top: '7%' } },

  // ---------- already ----------
  { id: 'already-big', kind: 'big', range: [0.915, 1], reveal: 'fade', size: 20, gone: true,
    lines: ['Already'], at: { left: '5%', top: '5%' } },
  { id: 'already-reload', kind: 'sys', range: [0.96, 1], reveal: 'type', span: 0.02, cursor: true,
    lines: ['> reload world_02'], at: { left: '5.4%', bottom: '9%' } },
  { id: 'already-cap', kind: 'cap', range: [0.93, 1], reveal: 'fade',
    lines: ['You’re back.', 'That was quick.'], at: { right: '5%', bottom: '9%' }, align: 'right' },
]
