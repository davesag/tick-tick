import type { Pixels } from './pixels.ts'

export function lighthouse({ ctx, w, h, box, line, glow, int, gradient, oval, poly }: Pixels, progress?: number) {
  const deep = '#071929', slate = '#1c3650', foam = '#b9f5ed'
  box(0, 0, w, h, gradient(0, 88, '#111830', '#34446a', '#47889c', '#b0d3d3'))
  glow(393, 36, 62, '#94f7ff8c')
  // A fork of lightning behind banks of heavy cloud.
  for (const [x, y, u, v] of [[365,0,392,21],[392,21,383,23],[383,23,404,41],
    [404,41,397,40],[397,40,414,66],[395,34,377,38],[377,38,382,41],[382,41,368,53]]) {
    line(x, y, u, v, '#98ffff40', 3)
    line(x, y, u, v, foam)
  }
  for (let i = 0; i < 120; i++) {
    const x = int(w), y = int(20) + 8 * Math.cos(x / 30)
    oval(x, y - 6, 15 + int(35), 4 + int(9), '#0d1c3e66')
    box(x, y + 13, 12 + int(46), 1 + int(3), '#45658980')
  }
  for (let x = 0; x < w; x++) {
    const y = 70 + 5 * Math.sin(x / 30) + Math.sin(x / 5) + int(2)
    box(x, y, 1, 90 - y, '#336582')
  }
  // Freighter with a signal lamp at the bow.
  ctx.save()
  ctx.translate(Math.round((progress ?? 0) * 65), 0)
  if (progress === 1) {
    ctx.translate(365, 81)
    ctx.rotate(-0.16)
    ctx.translate(-365, -81)
  }
  poly(slate, 298,73, 365,73, 358,81, 306,81)
  box(308, 65, 16, 9, slate)
  box(311, 61, 10, 6, slate)
  box(336, 52, 1, 23, slate)
  line(315, 61, 336, 53, slate, 1, 2)
  line(336, 53, 359, 73, slate)
  for (let i = 0; i < 4; i++) box(310 + 4 * i, 67, 2, 1, '#ffe2a8')
  if (progress !== 1) {
    glow(359, 71, 9, '#ffe69ccc')
    box(358, 70, 3, 2, '#fff6ba')
  }
  ctx.restore()
  box(0, 81, w, 31, gradient(81, h, '#2e7486', '#103854', '#09152a'))
  for (let i = 0; i < 1300; i++) {
    const x = int(w), y = 81 + int(32)
    box(x, y, 1 + int(11), 1, int(2) ? '#7be8ee66' : '#0a1d3b77')
  }
  for (let i = 0; i < 4; i++) {
    for (let x = 0; x < w; x++) {
      const y = 85 + i * 8 + 3 * Math.sin(x / 9 + i * 12) + 2 * Math.sin(x / 4) + int(3)
      box(x, y, 1, 6, '#082337aa')
      if (int(4)) box(x, y - 1, 2, 1, '#a0edf0aa')
    }
  }
  poly(deep, 383,112, 403,98, 416,97, 433,81, 451,77, 484,79, 523,97, 540,94, 560,112)
  for (let i = 0; i < 75; i++) {
    const x = 408 + int(106), y = 79 + int(26) + Math.abs(459 - x) / 3
    line(x, y, x - 5, y + 8, int(2) ? '#345473' : '#112b42', 2)
  }
  // Bands follow the taper of the tower. The lens casts a shaft of light into the mist.
  for (let y = 28; y <= 80; y++) {
    const r = 8 + Math.floor((y - 27) / 8)
    const red = y >= 42 && y <= 52 || y >= 66 && y <= 76
    box(458 - r, y, 2 * r, 1, red ? '#66243b' : '#406079')
    box(458 - r, y, r + 2, 1, red ? '#c64145' : '#9ebcc3')
    box(458 - r, y, 4, 1, red ? '#ff6040' : '#e7e4c9')
  }
  for (const y of [34, 46, 58, 69]) box(454, y, 3, 6, deep)
  box(454, 58, 2, 5, '#ffb25a')
  box(443, 26, 30, 3, deep)
  box(448, 14, 20, 13, deep)
  poly(deep, 444,15, 458,6, 472,15)
  box(457, 1, 2, 9, deep)
  const lit = progress === undefined
  box(450, 16, 16, 8, lit ? '#ffce66' : '#3a6081')
  box(449, 17, 11, 6, lit ? '#fffcd6' : '#799bb4')
  for (let x = 444; x <= 472; x += 4) box(x, 23, 1, 4, deep)
  box(443, 23, 30, 1, deep)
  if (lit) {
    for (let i = 0; i < 234; i++) {
      const spread = Math.round(2 + i * 0.083)
      box(451 - i, 19 + i * 0.17 - spread, 1, spread * 2, 'rgba(255,233,169,' + (0.67 - i / 350) + ')')
    }
    glow(454, 20, 26, '#ffb349cb')
  }
  box(475, 69, 21, 13, deep)
  poly(deep, 472,70, 484,61, 499,70)
  box(478, 72, 4, 5, '#ffcc79')
  box(486, 72, 3, 5, '#ffcc79')
  for (let i = 0; i < 430; i++) {
    const x = int(w), y = int(h)
    line(x, y, x - 3, y + 5, '#dafafa33')
  }
  // Breaking surf below the rocks.
  for (let i = 0; i < 180; i++) {
    const x = 365 + int(54)
    box(x, 105 - Math.sin((x - 362) / 18) * int(19), 1 + int(5), 1 + int(2), '#d0ffff9f')
  }
}
