import type { Pixels } from './pixels.ts'

export function harbour({ ctx, w, h, box, line, glow, int, random }: Pixels, progress = 0) {
  const ink = '#08151f', steel = '#102838', blue = '#1c4356', gold = '#ff9945'
  const sky = ctx.createLinearGradient(0, 0, 0, 85)
  ;['#112938', '#24536a', '#488197', '#87b4b8', '#ffc17a'].forEach((c, i) => sky.addColorStop(i / 4, c))
  box(0, 0, w, h, sky)
  glow(400, 52, 123, '#ffb878bd')
  for (let i = 0; i < 100; i++) box(int(w), int(34), 1, 1, '#dae9dc66')
  for (let y = -20; y <= 20; y++) {
    const r = Math.round(Math.sqrt(400 - y * y))
    box(400 - r, 47 + y, 2 * r + 1, 1, y < 1 ? '#fff3c4' : '#ffdc8b')
  }
  for (let i = 0; i < 115; i++) {
    const x = int(w), y = int(67)
    const colour = y < 38 ? '#17394b40' : random() > 0.5 ? '#40697b4d' : '#ffdc9f42'
    for (let j = 0; j < 8; j++) box(x + int(48), y + int(5), 5 + int(40), 1 + int(2), colour)
  }
  for (const [x, y] of [[355, 26], [364, 31], [374, 19], [475, 39]]) {
    line(x - 3, y - 1, x, y + 1, steel)
    line(x, y + 1, x + 3, y - 2, steel)
  }
  // Layers of headland, receding into haze.
  for (const [i, colour] of ['#567887', '#33596b', '#24495b'].entries()) {
    for (let x = 0; x < w; x++) {
      const edge = Math.sin(x / 19 + i * 3) * 4 + Math.sin(x / 5 + i * 2) + int(2)
      const y = 59 + i * 6 + edge + 15 * Math.exp(-(((x - 402) / 43) ** 2))
      box(x, y, 1, 86 - y, colour)
    }
  }
  function light(x: number, y: number) {
    glow(x, y, 5, '#ff7e2a99')
    box(x, y, 2, 1, gold)
    box(x, y, 1, 1, '#fff5bb')
  }
  function crane(x: number, y: number, scale: number, direction: number, colour: string) {
    const u = scale * direction
    line(x - 5 * u, 82, x, y, colour, 2)
    line(x + 5 * u, 82, x, y, colour, 2)
    line(x - 8 * u, y, x + 24 * u, y - 9 * scale, colour, 2)
    line(x - 8 * u, y, x, y - 10 * scale, colour)
    line(x, y - 10 * scale, x + 24 * u, y - 9 * scale, colour)
    line(x, y - 10 * scale, x, y, colour)
    line(x + 20 * u, y - 8 * scale, x + 20 * u, y + 6 * scale, colour)
    box(x - 2, y - 2, 6, 5, colour)
    box(x + 20 * u - 1, y + 6 * scale, 3, 2, colour)
    light(x, y - 10 * scale)
  }
  crane(272, 46, 1.6, 1, blue)
  crane(331, 59, 0.75, -1, '#27495a')
  crane(514, 53, 1.15, -1, steel)
  for (let x = 0; x < w; x += 4 + int(12)) {
    if (x > 358 && x < 485) continue
    const y = 66 + int(12)
    box(x, y, 12, 85 - y, blue)
    if (int(4) === 0) box(x + 3, y - 8, 2, 11, blue)
    if (int(3) === 0) light(x, y + 2)
  }
  // The beacon and keeper's cottage.
  for (let x = 411; x < 500; x++) {
    const y = 67 + Math.abs(x - 451) * 0.5 + int(4)
    box(x, y, 1, Math.max(0, 86 - y), steel)
  }
  for (let y = 36; y <= 72; y++) {
    const half = 4 + Math.floor((y - 36) / 12)
    box(446 - half, y, half * 2, 1, steel)
    box(446 - half, y, half - 1, 1, y > 46 && y < 55 ? '#893d29' : '#ffd39a')
    box(446 - half, y, 1, 1, '#fff1bc')
  }
  box(439, 34, 14, 3, ink)
  box(441, 26, 10, 9, ink)
  for (let i = 0; i < 6; i++) box(440 + i, 26 - i, 12 - 2 * i, 1, ink)
  box(446, 16, 1, 9, ink)
  box(442, 28, 7, 5, gold)
  for (let x = 449; x < w; x++) {
    const spread = 2 + (x - 449) * 0.13
    box(x, 30 - spread, 1, spread * 2, `rgba(255,231,158,${0.53 * (w - x) / 151})`)
  }
  glow(446, 30, 18, '#ffb441cc')
  box(443, 29, 5, 3, '#fffbd4')
  box(444, 45, 2, 3, steel)
  box(444, 60, 2, 3, steel)
  box(454, 63, 15, 10, ink)
  for (let i = 0; i < 6; i++) box(452 + i, 63 - i, 19 - i * 2, 1, ink)
  light(458, 67)
  light(464, 67)
  const rise = Math.round(progress * 18)
  const horizon = 82 - Math.round(rise / 3)
  const water = ctx.createLinearGradient(0, horizon, 0, h)
  water.addColorStop(0, '#467586')
  water.addColorStop(1, '#0d2a3b')
  box(0, horizon, w, h - horizon, water)
  for (let i = 0; i < 1600; i++) {
    const x = int(w), y = horizon + int(h - horizon)
    const warm = Math.abs(x - 397) < int(29) + 6 || Math.abs(x - 446) < int(9)
    box(x, y, 1 + int(10), 1, warm && int(3) ? ['#ffd38c', '#ff9f52', '#dd8150'][int(3)] : int(2) ? '#92c3c449' : '#0b233888')
  }
  // Near dock, pilings, gantry, slack cables and a suspended lifting hook.
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, w, rise ? 96 - rise : h)
  ctx.clip()
  for (const [left, length] of [[0, 340], [490, 110]]) {
    box(left, 78, length, 6, steel)
    for (let x = left; x < left + length; x += 10) {
      box(x, 73, 2, 19 + int(3), steel)
      box(x, 92, 2, 3 + int(4), '#10283888')
      line(x, 90, x + 8, 83, steel)
      if (int(3) === 0) light(x, 75)
    }
    box(left, 74, length, 1, steel)
  }
  ctx.restore()
  box(0, 93, 244, 26, ink)
  box(0, 84, 274, 6, ink)
  for (let x = 25; x < 270; x += 16) box(x, 77, 4, 35, ink)
  box(535, 92, 74, 22, ink)
  for (const x of [523, 545, 559, 594]) box(x, 78 - int(13), 6, 38, ink)
  line(550, 0, 583, 92, ink, 6)
  line(595, 0, 562, 92, ink, 7)
  box(493, 0, 107, 6, ink)
  box(494, 8, 105, 2, ink)
  for (let x = 496; x < 599; x += 8) line(x, 3, x + 6, 8, ink, 2)
  line(505, 3, 579, 11, ink, 1, 16)
  box(500, 6, 1, 24, ink)
  box(505, 6, 1, 24, ink)
  box(499, 28, 8, 5, ink)
  box(502, 33, 2, 6, ink)
  box(503, 38, 5, 2, ink)
  box(507, 35, 2, 4, ink)
  box(586, 31, 14, 61, ink)
  light(565, 48)
  line(131, -6, 297, 5, ink, 2, 29)
  line(293, -5, 358, -8, ink, 1, 19)
  line(271, -7, 357, -10, ink, 1, 16)
  box(294, 0, 4, 86, ink)
  box(286, 6, 21, 2, ink)
  for (const x of [289, 300, 305]) box(x, 3, 1, 4, ink)
  line(296, 18, 312, 18, ink, 2)
  box(310, 17, 2, 6, ink)
  box(308, 22, 6, 2, ink)
  glow(311, 25, 15, '#ff973f99')
  box(309, 24, 4, 2, '#ffe3a0')
  if (rise) {
    // The closest pilings disappear under a second, darker line of surf.
    for (const [left, width] of [[0, 312], [520, 80]]) {
      box(left, h - rise, width, rise, '#102c3de6')
      for (let i = 0; i < width; i++) {
        const y = h - rise + int(rise)
        box(left + int(width), y, 1 + int(9), 1, y < h - rise + 2 ? '#b9dfda80' : '#45758966')
      }
    }
  }
}
