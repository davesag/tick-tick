import type { Pixels } from './pixels.ts'

export function tigerAdventure({ w, h, box, line, oval, glow, gradient, int, poly }: Pixels) {
  const ink = '#241c24', green = '#0b3733', jade = '#19624a'
  box(0, 0, w, h, gradient(0, h, '#587441', '#e4b652', '#fff1aa', '#40754a'))
  glow(426, 50, 97, '#fff3b8ab')
  // Lianas, bamboo and the silhouette of a ruined temple.
  for (let i = 0; i < 34; i++) {
    const x = int(w)
    line(x, 0, x + int(39) - 19, h, '#4b612f47', 2 + int(7))
    for (let j = 0; j < 9; j++) oval(x + int(32), int(26), int(16) + 4, 4 + int(5), '#294c2f45')
  }
  for (let i = 0; i < 7; i++) {
    box(295 + i * 7, 96 - i * 6, 110 - i * 14, 7, '#527048')
    box(293 + i * 7, 96 - i * 6, 114 - i * 14, 2, '#85954c')
  }
  box(338, 44, 24, 17, '#3d6040')
  box(346, 47, 8, 15, green)
  box(335, 42, 30, 4, '#44643d')
  box(341, 38, 18, 4, '#587343')
  for (let i = 0; i < 14; i++) box(348 - i, 61 + 3 * i, 4 + 2 * i, 2, '#a6a855')
  // Both sides of the face use the same coordinates, mirrored at the nose.
  const centre = 441
  const fur = gradient(11, 95, '#ffc055', '#f88626', '#ae361b')
  const cream = '#fff1bc', shadow = '#d6aa7c', rust = '#b8411c'
  oval(centre, 92, 73, 41, '#96371f')
  for (const sign of [-1, 1]) {
    const x = (u: number) => centre + sign * u
    function patch(colour: string | CanvasGradient, ...points: number[]) {
      poly(colour, ...points.map((v, i) => i % 2 ? v : x(v)))
    }
    oval(x(35), 25, 13, 15, ink)
    oval(x(36), 24, 10, 11, '#ee7827')
    oval(x(36), 25, 8, 9, '#522429')
    oval(x(38), 22, 4, 4, shadow)
    patch(ink, -1,12, 19,14, 33,20, 43,38, 48,53, 46,56, 52,70, 47,67, 46,78,
      34,85, 19,96, 10,103, -1,104)
    patch(fur, -1,14, 18,15, 31,21, 41,38, 46,53, 43,55, 49,66, 44,64, 43,76,
      32,83, 20,92, 10,99, -1,101)
    // Pale cheek tufts, chin and the deep stripes on the forehead.
    patch(cream, 16,74, 37,50, 43,59, 40,59, 46,70, 41,68, 40,77, 34,80, 34,75, 26,86, 12,91)
    patch(shadow, 0,82, 19,87, 14,98, 8,101, -1,101)
    patch(ink, 0,16, 19,16, 26,20, 13,19, 0,22)
    patch(ink, 14,22, 27,23, 32,29, 23,26, 9,27)
    patch(ink, 0,25, 8,23, 4,30, 0,37)
    patch(ink, 28,28, 36,32, 39,40, 30,35, 19,34)
    patch(ink, 0,33, 8,30, 22,31, 11,34, 5,42, 0,45)
    patch(ink, 42,41, 33,44, 45,49, 35,48, 32,46)
    patch(ink, 47,53, 35,51, 25,59, 37,55, 46,60)
    patch(ink, 42,61, 31,61, 20,68, 34,65, 45,70)
    patch(ink, 40,72, 30,70, 19,74, 34,74, 38,77)
    patch(ink, 39,79, 26,77, 23,83, 31,81, 32,85)
    // Brows, eyes and tear lines.
    patch(cream, 8,43, 15,37, 28,37, 36,42, 27,41, 14,47)
    patch(cream, 12,53, 25,48, 31,49, 23,57, 17,59)
    patch(ink, 5,46, 14,47, 29,41, 36,43, 29,47, 25,53, 15,54, 11,50)
    patch(ink, 10,48, 14,52, 16,60, 12,65, 12,56)
    patch('#cbee63', 13,48, 26,45, 24,50, 19,52, 16,51)
    oval(x(19), 49, 1, 3, ink)
    box(x(17), 47, 2, 2, '#fffcd7')
    patch(rust, 11,52, 9,62, 4,68, 11,70, 17,65)
    patch('#ffce6a', -1,50, 4,56, 7,68, -1,68)
    // Muzzle, whisker roots and whiskers.
    oval(x(10), 82, 14, 10, ink)
    oval(x(11), 79, 14, 10, cream)
    patch(ink, -1,66, 11,66, 14,69, 2,79, -1,80)
    patch('#893840', -1,67, 10,67, 6,70, 0,75)
    for (const [u, v] of [[9,76],[14,74],[18,76],[7,80],[13,79],[17,81],[11,84]]) box(x(u), v, 2, 1, rust)
    for (let j = 0; j < 3; j++) line(x(17), 78 + j * 3, x(54 + j * 3), 72 + j * 10, '#fff3cbbf', 1, -4)
    patch(ink, 48,74, 59,69, 56,80, 47,88, 52,79)
    patch(ink, 40,84, 45,82, 37,95, 30,100)
  }
  // Vines and broad leaves frame the portrait.
  for (const x of [275, 299, 502, 554, 584]) {
    line(x, 0, x + 12, 97, green, 3)
    for (let j = 0; j < 8; j++) {
      const y = j * 11 + int(6), a = x + y / 8
      const b = a + (j % 2 ? 1 : -1) * (8 + int(19))
      poly(j % 3 ? jade : green, a,y, b,y-11, b,y-5, a,y+4)
    }
  }
  for (let i = 0; i < 130; i++) {
    const x = 230 + int(380)
    const tall = Math.min(71, Math.abs(x - centre) * 0.56)
    const u = x + int(40) - 20, v = h - int(tall) - 6
    poly([jade, green, '#06282a', '#258052'][int(4)], x-7,h, x-6,v+13, u,v, x+6,v+12, x+7,h)
    line(x, h, u, v, '#b8d15b70')
  }
  for (let i = 0; i < 50; i++) {
    const x = 240 + int(360), y = int(h)
    if (Math.abs(x - centre) < 65) continue
    glow(x, y, 5, '#ffdc4bdd')
    box(x, y, 1, 1, '#ffffaf')
  }
}
