export const TW = 44
export const TH = 22
export const ZH = 22 // pixeles por unidad de altura

export interface Cam { ox: number; oy: number; zoom: number }

export const project = (x: number, y: number, z: number, cam: Cam): [number, number] => [
  ((x - y) * TW) / 2 * cam.zoom + cam.ox,
  ((x + y) * TH) / 2 * cam.zoom - z * ZH * cam.zoom + cam.oy,
]

export function poly(ctx: CanvasRenderingContext2D, pts: [number, number][], fill?: string, stroke?: string, lw = 1) {
  ctx.beginPath()
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])))
  ctx.closePath()
  if (fill) { ctx.fillStyle = fill; ctx.fill() }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke() }
}

/** Caja isometrica: x,y es la esquina (casillas), w,d,h tamanos. Dibuja cara superior y las dos visibles. */
export function box(
  ctx: CanvasRenderingContext2D, cam: Cam, x: number, y: number, z: number, w: number, d: number, h: number,
  top: string, left: string, right: string,
) {
  const P = (a: number, b: number, c: number) => project(a, b, c, cam)
  poly(ctx, [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], left)
  poly(ctx, [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], right)
  poly(ctx, [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], top)
}

export function rgba(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16)
  return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'
}

/** Texto tumbado sobre el suelo, siguiendo el eje x del plano. */
export function floorText(
  ctx: CanvasRenderingContext2D, cam: Cam, text: string, x: number, y: number, maxW: number, size: number, color: string,
  outline?: string,
) {
  ctx.save()
  const [sx, sy] = project(x, y, 0, cam)
  const ax = (TW / 2) * cam.zoom
  const ay = (TH / 2) * cam.zoom
  ctx.transform(ax, ay, -ax, ay, sx, sy)
  ctx.font = '800 1px Arial, sans-serif'
  const wText = ctx.measureText(text).width
  const s = Math.min(size, maxW / wText)
  ctx.font = '800 ' + s + 'px Arial, sans-serif'
  ctx.fillStyle = color
  ctx.textBaseline = 'alphabetic'
  if (outline) {
    // Contorno para que se lea aunque pase por encima de mesas o agentes.
    ctx.strokeStyle = outline
    ctx.lineWidth = s * 0.22
    ctx.lineJoin = 'round'
    ctx.strokeText(text, 0, 0)
  }
  ctx.fillText(text, 0, 0)
  ctx.restore()
}
