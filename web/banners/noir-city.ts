import type { Pixels } from './pixels.ts'

export function noirCity({ w, h, box, line, glow, gradient, int, oval, poly }: Pixels) {
  const night = '#0b0c1b', near = '#22233a', neon = '#ff4268', silver = '#d5e7f0'
  box(0, 0, w, h, gradient(0, 86, '#171a38', '#605882', '#b5adc6', '#fca1a6'))
  glow(420, 35, 69, '#d7e4ffae')
  oval(420, 35, 24, 24, '#fff8db')
  for (let i = 0; i < 80; i++) {
    box(int(w), int(47), int(80), 1 + int(3), '#6058824a')
  }
  // Three layers of rooftops and lit office windows.
  for (const [depth, wall] of ['#655f80', '#404261', '#292942'].entries()) {
    for (let x = 0; x < w;) {
      const width = 8 + int(16)
      const y = 50 + 13 * depth - int(36) + 26 * Math.exp(-(((x - 420) / 34) ** 2))
      box(x, y, width, h - y, wall)
      box(x + 3, y - 3, width / 2, 5, wall)
      box(x + 4, y - int(13), 1, 14, wall)
      box(x, y, 1, h - y, '#c9bfd933')
      for (let v = y + 4; v < h; v += 5) {
        for (let u = x + 2; u < x + width - 2; u += 4) {
          if (!int(3)) box(u, v, 2, 2, int(4) ? '#dbe9ffac' : '#ffac8d')
        }
      }
      x += width + int(4)
    }
  }
  for (let i = 0; i < 5; i++) {
    box(362 + i * 3, 44 - i * 6, 30 - i * 6, 52, near)
    box(364 + i * 3, 45 - i * 6, 1, 42, '#88889e')
  }
  box(376, 5, 2, 23, near)
  box(376, 6, 2, 2, neon)
  for (let j = 0; j < 10; j++) box(378, 28 + j * 5, 3, 2, '#ffe3b2')
  // Fire escapes above the street and a neon hotel sign.
  box(508, 0, 92, h, night)
  for (let y = 0; y < h; y += 25) {
    box(490, y + 3, 107, 3, near)
    line(493, y + 6, 520, y + 27, near, 2)
    for (let x = 522; x < w; x += 20) {
      box(x, y + 9, 10, 13, int(3) ? '#363451' : '#c76c79')
      box(x + 4, y + 9, 2, 13, night)
      box(x, y + 13, 10, 2, night)
    }
  }
  box(477, 6, 18, 63, night)
  box(479, 7, 14, 61, '#961c45')
  box(480, 8, 12, 59, '#2f102c')
  glow(484, 40, 52, '#ff124747')
  for (const [i, rows] of [[5,5,7,5,5],[7,5,5,5,7],[7,2,2,2,2],[7,4,6,4,7],[4,4,4,4,7]].entries()) {
    const y = 11 + i * 11
    glow(486, y + 5, 12, '#ff0b508a')
    rows.forEach((bits, row) => {
      for (let b = 0; b < 3; b++) if (bits & (4 >> b)) box(483 + b * 2, y + row * 2, 2, 2, '#ffc0bc')
    })
  }
  box(0, 93, w, 20, night)
  for (let i = 0; i < 360; i++) {
    const x = int(w), y = 94 + int(18)
    box(x, y, 2 + int(9), 1, Math.abs(x - 482) < int(25) ? '#fa42685e' : '#a3a0d040')
  }
  // Rain and a distant line of tail lights.
  for (let i = 0; i < 420; i++) {
    const x = int(w), y = int(h)
    line(x, y, x - 2, y + 5, '#d9edff30')
  }
  for (let x = 310; x < 500; x += 9) {
    glow(x, 88, 4, '#fe355791')
    box(x, 88, 2, 1, neon)
  }
  box(287, 80, 230, 3, night)
  box(287, 79, 230, 1, silver)
  for (let x = 289; x < 515; x += 17) box(x, 81, 2, 14, night)
  line(214, -2, 360, -11, night, 2, 34)
  line(247, -6, 360, -11, night, 1, 25)
  // A solitary figure in a fedora, edged in moonlight and reflected neon.
  poly(night, 391,112, 398,72, 414,63, 411,56, 420,59, 421,46, 435,43, 437,53,
    434,61, 443,56, 441,65, 454,72, 462,112)
  poly(night, 403,45, 414,41, 418,29, 434,28, 440,39, 452,42, 447,45, 412,47)
  line(418, 29, 433, 28, silver)
  line(414, 40, 418, 30, silver)
  line(415, 39, 438, 37, '#38354b', 2)
  line(398, 72, 414, 63, '#b2bfde')
  line(397, 74, 392, 106, '#8491a9')
  line(441, 65, 454, 72, neon)
  line(454, 73, 460, 101, '#922344')
  poly(near, 413,58, 424,64, 431,81, 418,66)
  poly(near, 445,71, 451,76, 455,100, 449,85)
  box(298, 0, 7, 112, night)
  box(296, 10, 48, 3, night)
  box(333, 12, 2, 14, night)
  poly(night, 326,30, 332,23, 337,23, 343,30)
  glow(334, 32, 15, '#fdb67288')
  box(329, 30, 11, 2, '#fff2c8')
}

export function trafficLight({ box, glow, oval, int }: Pixels, stopped: boolean) {
  const colour = stopped ? '#ff3253' : '#3be7b5'
  const y = stopped ? 53 : 69
  box(372, 63, 3, 34, '#0b0c1b')
  box(366, 47, 15, 29, '#0b0c1b')
  box(366, 47, 15, 1, '#d5e7f0')
  for (const row of [53, 61, 69]) oval(373, row, 4, 3, '#22233a')
  glow(373, y, 18, colour + 'cc')
  oval(373, y, 4, 3, colour)
  box(372, y - 1, 3, 2, '#fffde8')
  for (let i = 0; i < 10; i++) box(366 + int(10), 97 + int(14), 2 + int(8), 1, colour + '88')
}
