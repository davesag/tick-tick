// A fresh seed makes each panorama repeatable across game loads and previews.
export function pixels(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const w = canvas.width = 600
  const h = canvas.height = 112
  let seed = 141
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const int = (n: number) => Math.floor(random() * n)
  function box(x: number, y: number, width: number, height: number, colour: string | CanvasGradient) {
    ctx.fillStyle = colour
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height))
  }
  function line(x: number, y: number, x1: number, y1: number, colour: string, size = 1, sag = 0) {
    const steps = Math.ceil(Math.max(Math.abs(x1 - x), Math.abs(y1 - y)))
    for (let n = 0; n <= steps; n++) {
      const t = steps ? n / steps : 0
      box(x + (x1 - x) * t, y + (y1 - y) * t + 4 * t * (1 - t) * sag, size, size, colour)
    }
  }
  function glow(x: number, y: number, r: number, colour: string) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r)
    grad.addColorStop(0, colour)
    grad.addColorStop(1, colour.slice(0, 7) + '00')
    box(x - r, y - r, 2 * r, 2 * r, grad)
  }
  function gradient(top: number, bottom: number, ...stops: string[]) {
    const grad = ctx.createLinearGradient(0, top, 0, bottom)
    stops.forEach((c, i) => grad.addColorStop(i / (stops.length - 1), c))
    return grad
  }
  function oval(x: number, y: number, rx: number, ry: number, colour: string | CanvasGradient) {
    for (let j = -ry; j <= ry; j++) {
      const dx = Math.round(rx * Math.sqrt(1 - (j / ry) ** 2))
      box(x - dx, y + j, dx * 2 + 1, 1, colour)
    }
  }
  // Fill integer spans so diagonal edges have the same sharp steps as the line tool.
  function poly(colour: string | CanvasGradient, ...points: number[]) {
    const ys = points.filter((_, i) => i % 2)
    const end = Math.max(...ys)
    for (let y = Math.ceil(Math.min(...ys)); y < end; y++) {
      const xs: number[] = []
      for (let i = 0; i < points.length; i += 2) {
        const j = (i + 2) % points.length
        const a = points[i + 1], b = points[j + 1]
        if ((a > y) === (b > y)) continue
        xs.push(Math.round(points[i] + (points[j] - points[i]) * (y - a) / (b - a)))
      }
      xs.sort((a, b) => a - b)
      for (let i = 0; i < xs.length; i += 2) box(xs[i], y, xs[i + 1] - xs[i], 1, colour)
    }
  }
  return { ctx, w, h, box, line, glow, int, random, gradient, oval, poly }
}

export type Pixels = ReturnType<typeof pixels>
