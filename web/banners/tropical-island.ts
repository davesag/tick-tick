import type { Pixels } from './pixels.ts'

export function tropicalIsland({ w, h, box, line, oval, glow, gradient, int, poly }: Pixels) {
  box(0, 0, w, h, gradient(0, 70, '#176b9b', '#37b8ce', '#f8c0a3', '#ffe597'))
  glow(422, 45, 93, '#ffbf6999')
  for (let i = 0; i < 15; i++) {
    const x = int(w), y = 14 + int(44)
    for (let j = 0; j < 8; j++) {
      const r = int(8) + 2
      oval(x + int(46), y - r / 2, r * 2, r, '#ffe3cc')
    }
    box(x - 2, y - 1, 56, 4, '#ffb19c')
    box(x - 24, y + 4, 72, 1, '#ffdfbf')
  }
  glow(419, 42, 40, '#ffcc6fba')
  oval(419, 42, 17, 17, '#fff8c8')
  box(396, 47, 27, 2, '#ffda9c')
  box(429, 51, 22, 1, '#ffbf91')
  // A volcanic island, with ridges going from cool shadow to sunlit rock.
  poly('#447997', 240,71, 311,44, 325,48, 355,26, 378,45, 392,44, 412,69)
  poly('#21536b', 282,70, 310,50, 324,46, 337,25, 348,30, 355,25, 378,59, 404,70)
  poly('#4b9294', 324,46, 337,25, 348,30, 341,33, 346,55, 335,41)
  poly('#93b492', 355,25, 378,58, 366,53, 349,30)
  poly('#367f73', 306,69, 359,43, 372,53, 393,66, 406,70)
  for (let i = 0; i < 340; i++) {
    const x = 277 + int(129), y = 53 + Math.abs(x - 336) / 4 + int(15)
    oval(x, y, 2 + int(6), 2 + int(4), int(4) ? '#15655b' : '#368353')
  }
  box(0, 70, w, h - 70, gradient(70, h, '#13749b', '#129da4', '#53e1c6', '#16798c'))
  for (let i = 0; i < 1750; i++) {
    const x = int(w), y = 70 + int(42)
    box(x, y, 1 + int(10), 1, Math.abs(x - 420) < int(30) ?
      (int(2) ? '#ffe994' : '#fffadf') : int(2) ? '#d0fffba0' : '#07617745')
  }
  for (let x = 286; x < 398; x++) box(x, 68 + int(2), 1, 2, '#f9db94')
  // The sailboat at anchor.
  poly('#72283a', 406,81, 441,80, 435,86, 412,86)
  line(406, 81, 440, 80, '#fff1ce')
  box(422, 47, 1, 35, '#3a2d3a')
  poly('#f65532', 424,49, 440,77, 424,78)
  poly('#fff9d8', 420,52, 420,78, 403,78)
  poly('#ffd196', 419,57, 412,77, 404,77)
  line(424, 65, 436, 72, '#fff7c8', 2)
  for (let i = 0; i < 24; i++) box(412 + int(18), 86 + int(9), 2 + int(5), 1, '#92404475')
  for (const [x, y] of [[385, 20], [395, 15], [400, 24]]) {
    line(x - 3, y - 1, x, y + 1, '#144450')
    line(x, y + 1, x + 3, y - 2, '#144450')
  }
  // Shoreline and foam.
  for (let x = 423; x < w; x++) {
    const y = 88 + (555 - x) * 0.2 + 3 * Math.sin(x / 14) + int(2)
    box(x, y, 1, 39, '#fffde2')
    box(x, y + 2 + int(3), 1, 40, '#ffe2a3')
    if (int(3) === 0) box(x, y - 2, 4, 1, '#d2ffde')
  }
  // Palm fronds follow a bent spine with a comb of separate leaflets.
  function palm(x: number, y: number, bend: number, height: number, size: number) {
    const trunk = '#35283a', leaf = '#073c3b'
    for (let j = 0; j <= height; j++) {
      const dx = bend * (j / height) ** 1.6
      const width = Math.ceil(size * (4 + 5 * j / height))
      box(x + dx, y + j, width, 1, trunk)
      if (j % 5) box(x + dx, y + j, 2, 1, '#a55939')
    }
    for (const [u, v, bow] of [[-49,10,14],[-39,29,15],[-21,33,10],[-27,-6,9],
      [12,-15,6],[39,3,11],[46,21,16],[21,33,10],[4,27,5]]) {
      line(x, y, x + u * size, y + v * size, leaf, 2, -bow * size)
      for (let j = 1; j < 27; j++) {
        const t = j / 27
        const a = x + t * u * size, b = y + (t * v - 4 * t * (1 - t) * bow) * size
        const d = (1 - t) * 10 + int(4)
        line(a, b, a + Math.sign(u) * d * 0.83 * size, b + d * size, int(4) ? leaf : '#126048', 2)
        if (int(2)) box(a, b - 1, 2, 1, '#69a552')
      }
    }
    oval(x + 2, y + 4, 4, 3, trunk)
  }
  palm(551, 43, -11, 51, 0.72)
  palm(476, 24, 28, 78, 1)
  palm(300, 31, -25, 87, 1.25)
  for (let i = 0; i < 190; i++) {
    const x = int(2) ? 210 + int(130) : 482 + int(120)
    const y = 115 - (x > 480 ? (x - 480) * 0.25 : (340 - x) * 0.25)
    line(x, y, x - 6 + int(13), y - int(13), ['#14594c','#0b3c39','#062d39'][int(3)], 3)
  }
}
