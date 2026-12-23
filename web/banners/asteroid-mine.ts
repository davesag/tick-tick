import type { Pixels } from './pixels.ts'

export function asteroidMine({ w, h, box, line, glow, oval, poly, gradient, int }: Pixels) {
  const dark = '#110f29', steel = '#384064', blue = '#85b9d7', amber = '#ffad43'
  box(0, 0, w, h, gradient(0, h, '#0b0c23', '#30205a', '#682965'))
  glow(353, 82, 89, '#f1849dbb')
  for (let i = 0; i < 650; i++) {
    const x = int(w), y = int(h)
    box(x, y, 1, 1, int(2) ? '#9381cb' : '#ffe8fc')
    if (!int(30)) {
      glow(x, y, 6, '#ab95ffbb')
      box(x - 1, y, 3, 1, '#ffeadb')
      box(x, y - 1, 1, 3, '#ffeadb')
    }
  }
  // The far half of the rings disappears behind the gas giant.
  function rings(front: boolean) {
    for (let x = -76; x <= 76; x++) {
      for (const radius of [56, 61, 63, 64, 65, 67, 68, 74]) {
        if (Math.abs(x) > radius) continue
        const y = (front ? 1 : -1) * Math.sqrt(radius ** 2 - x ** 2) * 0.18 - x * 0.34
        box(366 + x, 55 + y, 1, 1, radius === 56 ? '#fcb6af99' : '#ffe7cead')
      }
    }
  }
  rings(false)
  oval(366, 55, 39, 39, gradient(16, 94, '#ffdaae', '#ed8293', '#985190', '#422978', '#221e4b'))
  for (let y = -37; y < 38; y++) {
    const span = Math.floor(Math.sqrt(38 ** 2 - y ** 2))
    for (let x = -span; x <= span; x++) {
      const band = y + x * 0.35 + 2 * Math.sin(x / 10 + y / 10)
      if (Math.sin(band * 0.8) > 0.42) box(366 + x, 55 + y, 1, 1, '#ffc39a4d')
      if (x > 19 - y * 1.12 - span * 0.65) box(366 + x, 55 + y, 1, 1, '#1b144a9e')
    }
  }
  rings(true)
  function rock(x: number, y: number, r: number) {
    const points = []
    for (let i = 0; i < 11; i++) {
      const a = i * Math.PI * 2 / 11, d = r * (0.7 + int(45) / 100)
      points.push(x + d * Math.cos(a), y + d * Math.sin(a) * 0.76)
    }
    poly(dark, ...points)
    poly('#675482', ...points.slice(8, 16), x, y)
    poly('#bc7494', ...points.slice(12, 18), x - r * 0.4, y - r * 0.4)
    poly('#332c55', x, y, ...points.slice(14, 20))
  }
  for (const [x, y, r] of [[290, 18, 19], [316, 83, 6], [411, 5, 6], [430, 29, 4],
    [545, 36, 14], [562, 48, 4], [301, 58, 4], [587, 13, 28], [394, 103, 8]]) rock(x, y, r)
  // Mining rig on the lip of the excavation.
  poly(dark, 369,112, 399,87, 407,72, 426,74, 437,63, 475,65, 492,74, 499,92,
    513,100, 535,79, 552,84, 578,63, 600,71, 600,112)
  for (let i = 0; i < 135; i++) {
    const x = 390 + int(210), y = 71 + int(47) + Math.min(Math.abs(456 - x), Math.abs(589 - x)) * 0.54
    rock(x, y, 2 + int(10))
  }
  for (const x of [421, 449, 473]) {
    box(x, 59, 4, 22, dark)
    line(x, 70, x + 11, 60, steel, 2)
    for (let y = 62; y < 75; y += 4) box(x, y, 2, 1, amber)
  }
  box(411, 55, 82, 7, dark)
  box(412, 55, 80, 1, blue)
  for (const [x, y, width] of [[416,43,22], [441,28,16], [457,38,12], [468,45,12]]) {
    box(x, y, width, 55 - y, dark)
    box(x, y, 3, 55 - y, steel)
    box(x, y, width, 2, blue)
    box(x, y + 3, width, 3, amber)
    for (let j = x + 1; j < x + width; j += 4) {
      box(j, y + 3, 1, 3, dark)
      box(j, y + 9, 2, 2, '#68eafc')
    }
  }
  line(419, 43, 448, 17, dark, 1, 8)
  for (const x of [447, 454, 461]) {
    const y = x === 447 ? 9 : 21
    box(x, y, 1, 37 - y, steel)
    glow(x, y, 4, '#ff4024dd')
    box(x, y, 1, 2, '#ffcf7c')
  }
  // Truss and ore cutter.
  line(469, 49, 502, 24, dark, 4)
  line(468, 44, 501, 19, amber, 2)
  for (let j = 0; j < 6; j++) line(472 + 5*j, 42 - 4*j, 476 + 5*j, 47 - 4*j, steel, 2)
  line(461, 21, 501, 22, steel, 1, 4)
  box(501, 20, 11, 10, dark)
  box(503, 22, 7, 3, amber)
  box(505, 30, 2, 12, steel)
  box(499, 40, 14, 8, dark)
  box(501, 43, 10, 3, amber)
  line(505, 48, 529, 89, '#ff493789', 5)
  line(506, 48, 530, 89, '#ff8a3d', 3)
  line(507, 48, 531, 89, '#fffde4')
  glow(531, 89, 27, '#ff4c00')
  for (let i = 0; i < 42; i++) {
    const dx = int(34) - 17, dy = -int(15)
    line(531 + dx, 89 + dy, 531 + dx * 1.3, 89 + dy * 1.3, '#ffca62')
  }
  oval(531, 89, 6, 2, '#fff7c5')
  for (let x = 414; x < 494; x += 15) {
    glow(x, 58, 7, '#ff8e1ccf')
    box(x, 57, 3, 2, '#fff3bb')
  }
}

// A short docking pass above the ore cutter, with twin blue manoeuvring jets.
export function shuttle({ box, poly, glow, line }: Pixels) {
  const hull = '#e7f3fa', dark = '#181735', steel = '#7379a0'
  glow(523, 18, 22, '#65ecff77')
  for (const y of [13, 20]) {
    box(524, y, 18, 3, '#289bc6')
    box(524, y + 1, 12, 1, '#9ffcfc')
    box(540, y - 1, 9, 5, dark)
    box(540, y, 2, 3, '#fff')
  }
  poly(dark, 541,16, 547,13, 542,5, 550,5, 560,12, 571,13, 581,20, 572,24, 540,24)
  poly(hull, 544,16, 558,13, 570,14, 578,20, 544,20)
  poly(steel, 545,7, 550,7, 559,14, 550,14)
  box(547, 10, 6, 2, '#ff9625')
  box(544, 20, 27, 2, steel)
  box(551, 16, 3, 6, '#ff9625')
  line(566, 15, 571, 16, dark, 2)
  line(572, 16, 575, 18, dark, 2)
  poly(steel, 558,18, 565,18, 556,26, 547,26)
  box(548, 25, 5, 1, hull)
  glow(578, 20, 5, '#78ffe4dd')
  box(577, 19, 2, 2, '#efffff')
}
