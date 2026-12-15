import type { Zone } from '../lib/layout'
import { deskSpots } from '../lib/layout'
import { TW, ZH, box, poly, project, rgba, type Cam } from './iso'

export interface Item { depth: number; draw: (ctx: CanvasRenderingContext2D) => void }

type Ctx = CanvasRenderingContext2D

const DESK_TOP = '#2b3237'
const DESK_L = '#171b1e'
const DESK_R = '#20262a'

// Paleta japonesa
const RED = '#c8362b'
const RED_L = '#8f2219'
const RED_R = '#a82a1f'
const WOOD = '#b98a57'
const WOOD_L = '#7d5a35'
const WOOD_R = '#946b40'
const DARK_WOOD = '#5b3a29'
const PAPER = '#f4eedb'
const PAPER_SH = '#d9cfb0'
const STONE = '#a9a79d'
const STONE_L = '#77756c'
const STONE_R = '#8d8b82'
const GREEN = '#4f8a3d'
const GREEN_L = '#78b05a'
const PINK = '#f5b6c8'
const PINK_L = '#e98fab'
const INDIGO = '#2d3a6b'

/** Rectangulo plano sobre el suelo. */
function flat(c: Ctx, cam: Cam, x: number, y: number, w: number, d: number, fill: string, stroke?: string, z = 0.02) {
  poly(c, [project(x, y, z, cam), project(x + w, y, z, cam), project(x + w, y + d, z, cam), project(x, y + d, z, cam)], fill, stroke, Math.max(1, cam.zoom))
}

/** Ovalo plano sobre el suelo (un circulo de radio rx, ry en casillas). */
function flatOval(c: Ctx, cam: Cam, cx: number, cy: number, rx: number, ry: number, fill?: string, stroke?: string, z = 0.02) {
  const pts: [number, number][] = []
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2
    pts.push(project(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z, cam))
  }
  poly(c, pts, fill, stroke, Math.max(1, cam.zoom))
}

/** Cilindro vertical de radio r (en casillas) y alto h. */
function cyl(c: Ctx, cam: Cam, x: number, y: number, z: number, r: number, h: number, top: string, side: string) {
  const [sx, sy] = project(x, y, z, cam)
  const rx = r * Math.SQRT2 * (TW / 2) * cam.zoom
  const ry = rx / 2
  const hh = h * ZH * cam.zoom
  c.fillStyle = side
  c.beginPath()
  c.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2)
  c.fill()
  c.fillRect(sx - rx, sy - hh, rx * 2, hh)
  c.fillStyle = top
  c.beginPath()
  c.ellipse(sx, sy - hh, rx, ry, 0, 0, Math.PI * 2)
  c.fill()
}

/** Masa redondeada (follaje, rocas, cuentas): r en casillas. */
function blob(c: Ctx, cam: Cam, x: number, y: number, z: number, r: number, fill: string, shade?: string) {
  const [sx, sy] = project(x, y, z, cam)
  const R = r * (TW / 2) * cam.zoom
  c.fillStyle = fill
  c.beginPath()
  c.ellipse(sx, sy, R, R * 0.85, 0, 0, Math.PI * 2)
  c.fill()
  if (shade) {
    c.fillStyle = shade
    c.beginPath()
    c.ellipse(sx + R * 0.22, sy + R * 0.22, R * 0.62, R * 0.5, 0, 0, Math.PI * 2)
    c.fill()
  }
}

function line(c: Ctx, cam: Cam, a: [number, number, number], b: [number, number, number], color: string, w = 1) {
  const p = project(a[0], a[1], a[2], cam)
  const q = project(b[0], b[1], b[2], cam)
  c.strokeStyle = color
  c.lineWidth = Math.max(1, w * cam.zoom)
  c.beginPath()
  c.moveTo(p[0], p[1])
  c.lineTo(q[0], q[1])
  c.stroke()
}

/** Caracter japones de pie (rotulos, kakejiku). */
function glyph(c: Ctx, cam: Cam, x: number, y: number, z: number, ch: string, size: number, color: string) {
  const [sx, sy] = project(x, y, z, cam)
  c.save()
  c.font = '700 ' + size * cam.zoom + 'px "Yu Gothic", "Meiryo", "MS Gothic", "Noto Sans JP", sans-serif'
  c.fillStyle = color
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(ch, sx, sy)
  c.restore()
}

/** Kakejiku: pergamino colgado en la pared con un ideograma. */
function scroll(c: Ctx, cam: Cam, x: number, y: number, ch: string, paper = PAPER, ink = '#1b1b1b') {
  box(c, cam, x - 0.38, y - 0.02, 0.85, 0.76, 0.06, 1.7, '#2a2a2a', '#2a2a2a', '#1a1a1a')
  box(c, cam, x - 0.3, y, 0.92, 0.6, 0.08, 1.54, paper, paper, PAPER_SH)
  glyph(c, cam, x, y + 0.1, 1.7, ch, 17, ink)
}

/** Farol de papel colgante. */
function chochin(c: Ctx, cam: Cam, x: number, y: number, z: number, t: number, seed: number) {
  line(c, cam, [x, y, z + 0.9], [x, y, z + 0.55], '#222', 1)
  const g = 0.35 + 0.15 * Math.sin(t / 500 + seed)
  blob(c, cam, x, y, z + 0.3, 0.7, rgba('#ffcf70', g))
  cyl(c, cam, x, y, z, 0.26, 0.5, '#f06a50', '#c53a2c')
  cyl(c, cam, x, y, z + 0.5, 0.18, 0.05, '#222', '#111')
  cyl(c, cam, x, y, z - 0.04, 0.18, 0.05, '#222', '#111')
}

/** Farol de piedra (ishidoro). */
function ishidoro(c: Ctx, cam: Cam, x: number, y: number, t: number) {
  cyl(c, cam, x, y, 0, 0.42, 0.18, STONE, STONE_L)
  cyl(c, cam, x, y, 0.18, 0.15, 0.5, STONE, STONE_R)
  box(c, cam, x - 0.34, y - 0.34, 0.68, 0.68, 0.68, 0.48, STONE, STONE_L, STONE_R)
  const g = 0.55 + 0.2 * Math.sin(t / 420 + x * 3)
  box(c, cam, x - 0.2, y + 0.34, 0.78, 0.4, 0.02, 0.3, '#000', rgba('#ffcf70', g), '#000')
  box(c, cam, x - 0.5, y - 0.5, 1.16, 1, 1, 0.16, STONE, STONE_L, STONE_R)
  blob(c, cam, x, y, 1.42, 0.18, STONE, STONE_R)
}

function bonsai(c: Ctx, cam: Cam, x: number, y: number) {
  box(c, cam, x - 0.35, y - 0.35, 0, 0.7, 0.7, 0.32, '#8a5a3a', '#4d3120', '#623f28')
  box(c, cam, x - 0.08, y - 0.08, 0.32, 0.16, 0.16, 0.5, '#5a3b2a', '#3a2519', '#47301f')
  blob(c, cam, x - 0.2, y, 1.1, 0.34, GREEN_L, GREEN)
  blob(c, cam, x + 0.22, y + 0.05, 1.0, 0.3, GREEN_L, GREEN)
  blob(c, cam, x, y - 0.05, 1.4, 0.34, GREEN_L, GREEN)
}

function sakura(c: Ctx, cam: Cam, x: number, y: number, t: number, s = 1) {
  cyl(c, cam, x, y, 0, 0.2 * s, 1.9 * s, '#6a4631', '#4a2f20')
  const blobs: [number, number, number, number][] = [[-0.9, 0.2, 2.5, 0.95], [0.9, -0.1, 2.4, 0.9], [0, 0.3, 3.0, 1.0], [-0.2, -0.7, 2.7, 0.85], [0.5, 0.7, 2.6, 0.8]]
  for (const [dx, dy, dz, r] of blobs) blob(c, cam, x + dx * s, y + dy * s, dz * s, r * s, PINK, PINK_L)
  for (let i = 0; i < 7; i++) {
    const ph = (t / 5200 + i / 7) % 1
    const px = x + ((i * 0.83) % 3) - 1.4 + Math.sin(ph * 7 + i) * 0.4
    const py = y + ((i * 1.37) % 3) - 1.2 + Math.cos(ph * 5 + i) * 0.3
    blob(c, cam, px, py, 2.4 * s * (1 - ph), 0.07, '#f9d3df')
  }
}

function bamboo(c: Ctx, cam: Cam, x: number, y: number, h: number, t: number, seed: number) {
  cyl(c, cam, x, y, 0, 0.11, h, GREEN_L, GREEN)
  for (let k = 1; k < 4; k++) cyl(c, cam, x, y, (h * k) / 4, 0.13, 0.05, '#3a6b2e', '#3a6b2e')
  const sw = Math.sin(t / 1100 + seed) * 0.12
  blob(c, cam, x + sw, y, h, 0.3, GREEN_L, GREEN)
  blob(c, cam, x + 0.2 + sw, y + 0.1, h - 0.5, 0.24, GREEN_L, GREEN)
}

/** Panel shoji: marco de madera con papel y rejilla. Eje a lo largo de x. */
function shoji(c: Ctx, cam: Cam, x: number, y: number, w: number, h = 1.6) {
  box(c, cam, x, y, 0, w, 0.12, h, WOOD, PAPER, PAPER_SH)
  const n = Math.max(1, Math.round(w / 1.1))
  for (let i = 0; i <= n; i++) line(c, cam, [x + (w * i) / n, y + 0.13, 0], [x + (w * i) / n, y + 0.13, h], WOOD_L, 1.4)
  for (let k = 0; k <= 3; k++) line(c, cam, [x, y + 0.13, (h * k) / 3], [x + w, y + 0.13, (h * k) / 3], WOOD_L, 1.4)
}

/** Tatami con su ribete. */
function tatami(c: Ctx, cam: Cam, x: number, y: number, w: number, d: number, z = 0.03) {
  flat(c, cam, x, y, w, d, '#c9cf8c', '#5f6a35', z)
  flat(c, cam, x + 0.08, y + 0.08, w - 0.16, d - 0.16, '#d4d99a', undefined, z + 0.005)
}

function zabuton(c: Ctx, cam: Cam, x: number, y: number, color = INDIGO) {
  box(c, cam, x - 0.45, y - 0.45, 0.02, 0.9, 0.9, 0.14, color, '#1e284b', '#25315a')
  cyl(c, cam, x, y, 0.16, 0.26, 0.14, '#d9d1b8', '#a89f84')
}

/** Futon con almohada en el extremo de y minima. */
function futon(c: Ctx, cam: Cam, x: number, y: number, w: number, d: number, blanket: string) {
  box(c, cam, x, y, 0.02, w, d, 0.18, '#f6f2e6', '#cfc8b2', '#e1dac4')
  box(c, cam, x + 0.15, y + 0.15, 0.2, w - 0.3, 0.55, 0.16, '#fffdf5', '#d8d1bb', '#e9e3cf')
  box(c, cam, x + 0.05, y + 0.85, 0.2, w - 0.1, d - 0.95, 0.12, blanket, '#1e284b', '#25315a')
}

/** Mesa baja redonda (chabudai) con tetera y tazas. */
function chabudai(c: Ctx, cam: Cam, x: number, y: number) {
  cyl(c, cam, x, y, 0, 0.12, 0.3, DARK_WOOD, '#3a2519')
  cyl(c, cam, x, y, 0.3, 0.8, 0.1, '#7a4f33', DARK_WOOD)
  blob(c, cam, x - 0.12, y, 0.55, 0.16, '#2c2c2c', '#444')
  blob(c, cam, x + 0.3, y + 0.2, 0.46, 0.07, '#f4f1e8')
  blob(c, cam, x + 0.25, y - 0.22, 0.46, 0.07, '#f4f1e8')
}

/** Lampara andon: caja de papel con luz calida. */
function andon(c: Ctx, cam: Cam, x: number, y: number, t: number) {
  const g = 0.5 + 0.15 * Math.sin(t / 650 + x)
  box(c, cam, x - 0.3, y - 0.3, 0, 0.6, 0.6, 0.12, DARK_WOOD, '#3a2519', '#47301f')
  box(c, cam, x - 0.26, y - 0.26, 0.12, 0.52, 0.52, 0.85, rgba('#ffe7a6', 0.95), rgba('#ffd98a', g + 0.35), rgba('#f2c978', g + 0.25))
  box(c, cam, x - 0.34, y - 0.34, 0.97, 0.68, 0.68, 0.1, DARK_WOOD, '#3a2519', '#47301f')
}

/** Roca de jardin zen. */
function rock(c: Ctx, cam: Cam, x: number, y: number, r: number) {
  blob(c, cam, x, y, 0.1, r, '#8d8b82', '#6b695f')
  blob(c, cam, x - r * 0.3, y - r * 0.25, 0.1 + r * 0.7, r * 0.55, '#a9a79d', '#8d8b82')
  blob(c, cam, x + r * 0.35, y + r * 0.1, r * 0.35, r * 0.28, '#5f8a4c')
}

/** La mesa de trabajo de todas las salas: mesa oscura, monitor con brillo del color de la sala y silla. (x, y) = centro de la mesa. */
export function drawDesk(c: Ctx, cam: Cam, x: number, y: number, color: string, glow: number) {
  box(c, cam, x - 0.8, y - 0.45, 0, 1.6, 0.9, 0.55, DESK_TOP, DESK_L, DESK_R)
  box(c, cam, x - 0.35, y - 0.38, 0.55, 0.7, 0.1, 0.5, '#0d1013', rgba(color, glow), '#0d1013')
  box(c, cam, x - 0.25, y + 0.55, 0, 0.5, 0.45, 0.35, '#111518', '#0c0f11', '#0c0f11')
}

export function buildProps(z: Zone, cam: Cam, t: number, count: number): Item[] {
  const items: Item[] = []
  const add = (x: number, y: number, draw: (c: Ctx) => void) => items.push({ depth: x + y, draw })
  // Suelo: se pinta antes que cualquier objeto o agente de la sala.
  const under = (draw: (c: Ctx) => void) => items.push({ depth: z.x + z.y - 1, draw })
  const X = z.x
  const Y = z.y
  if (z.kind === 'desks') {
    const seen = Math.min(z.agents, count)
    deskSpots(z).slice(0, seen).forEach((s, i) => {
      add(s.x, s.y, c => drawDesk(c, cam, s.x, s.y, z.color, 0.55 + 0.25 * Math.sin(t / 700 + i)))
    })
  }
  if (z.kind === 'table') {
    add(z.x + z.w / 2, z.y + z.h / 2, c => box(c, cam, z.x + z.w / 2 - 2.4, z.y + z.h / 2 - 1.1, 0, 4.8, 2.2, 0.55, '#3a4248', '#1b2024', '#262d32'))
  }
  if (z.kind === 'classroom') {
    add(z.x + 8, z.y + 1, c => box(c, cam, z.x + 4, z.y + 0.6, 0, 8, 0.25, 2.2, '#1a1f22', rgba('#ffd84d', 0.85), '#10141a'))
    deskSpots(z).forEach(s => add(s.x, s.y - 0.9, c => box(c, cam, s.x - 0.7, s.y - 1.2, 0, 1.4, 0.7, 0.5, DESK_TOP, DESK_L, DESK_R)))
    // Academia japonesa: kakejiku, shoji, mesa del sensei con soroban, estanteria y farolillos.
    under(c => {
      flat(c, cam, X + 2, Y + 3, 12, 6.4, rgba('#c9cf8c', 0.55), undefined, 0.025)
      for (let k = 0; k <= 12; k += 2) line(c, cam, [X + 2 + k, Y + 3, 0.03], [X + 2 + k, Y + 9.4, 0.03], 'rgba(95,106,53,0.5)', 1)
    })
    add(X + 2.4, Y + 0.7, c => scroll(c, cam, X + 2.4, Y + 0.7, '学'))
    add(X + 13.6, Y + 0.7, c => scroll(c, cam, X + 13.6, Y + 0.7, '道'))
    add(X + 8, Y + 1.9, c => {
      box(c, cam, X + 6.6, Y + 1.5, 0, 2.8, 0.8, 0.45, '#8a5a3a', '#4d3120', '#623f28')
      // soroban: marco con una fila de cuentas
      box(c, cam, X + 7.0, Y + 1.7, 0.45, 0.9, 0.45, 0.08, WOOD, WOOD_L, WOOD_R)
      for (let k = 0; k < 5; k++) blob(c, cam, X + 7.15 + k * 0.16, Y + 1.92, 0.58, 0.05, '#2a2a2a')
      blob(c, cam, X + 8.6, Y + 1.9, 0.5, 0.1, '#f4f1e8')
      blob(c, cam, X + 9.0, Y + 1.75, 0.52, 0.13, RED, RED_L)
    })
    for (let i = 0; i < 3; i++) {
      const sy = Y + 2.6 + i * 2
      add(X + 15, sy + 1.8, c => {
        box(c, cam, X + 14.9, sy, 0, 0.12, 1.8, 1.6, WOOD, PAPER, PAPER_SH)
        line(c, cam, [X + 15.02, sy + 0.9, 0], [X + 15.02, sy + 0.9, 1.6], WOOD_L, 1.4)
        line(c, cam, [X + 15.02, sy, 0.8], [X + 15.02, sy + 1.8, 0.8], WOOD_L, 1.4)
      })
    }
    add(X + 1.6, Y + 7.6, c => {
      box(c, cam, X + 0.9, Y + 7.0, 0, 1.6, 0.7, 1.5, '#7a4f33', '#3f2a1c', '#583a27')
      for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) box(c, cam, X + 1.0 + k * 0.36, Y + 7.69, 0.1 + r * 0.46, 0.3, 0.02, 0.36, '#000', ['#c8362b', '#2d3a6b', '#e8c15a', '#4f8a3d'][(r + k) % 4], '#000')
    })
    add(X + 12.8, Y + 8.6, c => bonsai(c, cam, X + 12.8, Y + 8.6))
    add(X + 5, Y + 0.9, c => chochin(c, cam, X + 5, Y + 0.9, 1.9, t, 1))
    add(X + 11, Y + 0.9, c => chochin(c, cam, X + 11, Y + 0.9, 1.9, t, 2))
  }
  if (z.kind === 'racks' || z.id === 'mineria') {
    const n = z.id === 'mineria' ? 4 : 8
    for (let i = 0; i < n; i++) {
      const x = z.x + 1.2 + i * (z.w - 3) / n
      const y = z.id === 'mineria' ? z.y + z.h - 1.6 : z.y + 1
      add(x, y, c => {
        box(c, cam, x, y, 0, 1, 0.8, 1.9, '#1b2125', '#101417', '#161b1f')
        for (let k = 0; k < 4; k++) {
          const on = Math.sin(t / 300 + i * 2 + k * 1.7) > -0.2
          box(c, cam, x + 0.1, y + 0.79, 0.25 + k * 0.4, 0.8, 0.03, 0.06, '#000', on ? rgba(z.color, 0.95) : '#0b0e10', '#000')
        }
      })
    }
  }
  if (z.id === 'bienestar') {
    // Sala de descanso: tatami, cojines, mesas bajas, futones, shoji y farolillos.
    under(c => {
      for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) tatami(c, cam, X + i * 2, Y + j * 2.5, 2, 2.5)
    })
    deskSpots(z).forEach(s => add(s.x, s.y, c => zabuton(c, cam, s.x, s.y)))
    add(X + 5, Y + 5, c => chabudai(c, cam, X + 5, Y + 5))
    add(X + 10, Y + 5, c => chabudai(c, cam, X + 10, Y + 5))
    add(X + 15.4, Y + 4.4, c => futon(c, cam, X + 14.6, Y + 1.2, 2.4, 3.2, INDIGO))
    add(X + 15.4, Y + 8.8, c => futon(c, cam, X + 14.6, Y + 5.4, 2.4, 3.2, '#7a2f3a'))
    for (let i = 0; i < 3; i++) add(X + 3.5 + i * 3.4, Y + 0.7, c => shoji(c, cam, X + 2 + i * 3.4, Y + 0.45, 3.2))
    add(X + 12.8, Y + 0.8, c => scroll(c, cam, X + 12.8, Y + 0.8, '休'))
    add(X + 1.4, Y + 8.4, c => andon(c, cam, X + 1.4, Y + 8.4, t))
    add(X + 12.8, Y + 8.8, c => andon(c, cam, X + 12.8, Y + 8.8, t))
    add(X + 1.5, Y + 5.4, c => bonsai(c, cam, X + 1.5, Y + 5.4))
    add(X + 8, Y + 8.9, c => chochin(c, cam, X + 8, Y + 8.9, 1.9, t, 3))
  }
  if (z.id === 'zen') {
    const cx = X + 8
    // Suelo: camino de piedras, jardin de arena rastrillada y estanque con carpas.
    under(c => {
      for (let i = 0; i < 5; i++) flatOval(c, cam, cx + (i % 2 ? 0.35 : -0.35), Y + 3.6 + i * 0.9, 0.42, 0.3, STONE, STONE_L, 0.03)
      flat(c, cam, X + 2.2, Y + 8.2, 11.6, 6.6, '#7a6a4c')
      flat(c, cam, X + 2.45, Y + 8.45, 11.1, 6.1, '#efe7d0', undefined, 0.04)
      for (let k = 0; k < 13; k++) line(c, cam, [X + 2.7, Y + 8.8 + k * 0.45, 0.05], [X + 13.3, Y + 8.8 + k * 0.45, 0.05], 'rgba(140,125,95,0.45)', 1)
      for (const [rx, ry, rr] of [[5.2, 10.9, 0.7], [10.6, 11.6, 0.55]] as const) {
        for (const k of [1.3, 1.9, 2.5]) flatOval(c, cam, X + rx, Y + ry, k, k * 0.8, '#efe7d0', 'rgba(140,125,95,0.6)', 0.055)
        flatOval(c, cam, X + rx, Y + ry, rr * 1.15, rr, '#efe7d0', undefined, 0.056)
      }
      flatOval(c, cam, X + 11, Y + 23.2, 3.9, 2.0, STONE, STONE_L)
      flatOval(c, cam, X + 11, Y + 23.2, 3.55, 1.7, '#3f9db3', undefined, 0.04)
      flatOval(c, cam, X + 10.2, Y + 22.7, 1.0, 0.45, rgba('#8fe0ee', 0.45), undefined, 0.05)
      flatOval(c, cam, X + 12.6, Y + 23.7, 0.38, 0.27, '#4d8f3e', undefined, 0.05)
      flatOval(c, cam, X + 9.4, Y + 24.0, 0.3, 0.22, '#4d8f3e', undefined, 0.05)
      for (let k = 0; k < 3; k++) {
        const a = t / 2000 * (1 + k * 0.25) + k * 2.1
        const kx = X + 11 + Math.cos(a) * 2.2
        const ky = Y + 23.2 + Math.sin(a) * 0.95
        const col = ['#ff8a3d', '#f4f1e8', '#e65a2a'][k]
        flatOval(c, cam, kx, ky, 0.42, 0.17, col, undefined, 0.06)
        flatOval(c, cam, kx - Math.sin(a) * 0.4, ky + Math.cos(a) * 0.2, 0.2, 0.1, col, undefined, 0.06)
      }
    })
    // Entrada: torii con el ideograma 禅, farolillos y arboles
    add(cx - 2, Y + 2.4, c => cyl(c, cam, cx - 2, Y + 2.4, 0, 0.24, 3.2, '#d6493c', RED_L))
    add(cx + 2, Y + 2.4, c => cyl(c, cam, cx + 2, Y + 2.4, 0, 0.24, 3.2, '#d6493c', RED_R))
    add(cx + 2.05, Y + 2.4, c => {
      box(c, cam, cx - 2.1, Y + 2.26, 2.4, 4.2, 0.28, 0.24, '#d6493c', RED_L, RED_R)
      box(c, cam, cx - 2.7, Y + 2.15, 3.15, 5.4, 0.5, 0.18, '#2a2a2a', '#111', '#1a1a1a')
      box(c, cam, cx - 2.5, Y + 2.2, 3.33, 5.0, 0.4, 0.14, '#1c1c1c', '#111', '#1a1a1a')
      box(c, cam, cx - 0.22, Y + 2.32, 2.65, 0.44, 0.1, 0.5, '#111', '#161616', '#0a0a0a')
      glyph(c, cam, cx, Y + 2.44, 2.9, '禅', 11, '#e8c15a')
    })
    add(X + 4.4, Y + 5.2, c => ishidoro(c, cam, X + 4.4, Y + 5.2, t))
    add(X + 11.6, Y + 5.2, c => ishidoro(c, cam, X + 11.6, Y + 5.2, t))
    add(X + 13.8, Y + 2.4, c => sakura(c, cam, X + 13.8, Y + 2.4, t))
    add(X + 2.4, Y + 4.2, c => sakura(c, cam, X + 2.4, Y + 4.2, t, 0.8))
    add(X + 1.5, Y + 1.4, c => bonsai(c, cam, X + 1.5, Y + 1.4))
    // Jardin de rocas
    add(X + 5.2, Y + 10.9, c => rock(c, cam, X + 5.2, Y + 10.9, 0.7))
    add(X + 6.6, Y + 11.8, c => rock(c, cam, X + 6.6, Y + 11.8, 0.4))
    add(X + 10.6, Y + 11.6, c => rock(c, cam, X + 10.6, Y + 11.6, 0.55))
    // Plataforma de meditacion con cojines y biombo
    under(c => {
      box(c, cam, X + 2, Y + 15.5, 0, 12, 5.4, 0.12, '#c9a46a', '#8a6a3c', '#a58350')
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) tatami(c, cam, X + 2.1 + i * 2.95, Y + 15.65 + j * 2.6, 2.9, 2.55, 0.13)
    })
    for (let i = 0; i < 4; i++) add(X + 4.2 + i * 2.2, Y + 15.9 + (i % 2) * 0.3, c => box(c, cam, X + 3.2 + i * 2.2, Y + 15.8 + (i % 2) * 0.3, 0.12, 2.1, 0.1, 1.5, '#e8d9a8', '#efe3bf', '#cdbf94'))
    deskSpots(z).forEach(s => add(s.x, s.y, c => zabuton(c, cam, s.x, s.y, '#6b2f3a')))
    add(X + 13.2, Y + 18.6, c => ishidoro(c, cam, X + 13.2, Y + 18.6, t))
    // Estanque: puente rojo y bambu
    add(X + 11, Y + 23.2, c => {
      box(c, cam, X + 9.2, Y + 22.7, 0.3, 3.6, 1.0, 0.12, RED, RED_L, RED_R)
      box(c, cam, X + 9.2, Y + 22.7, 0.42, 0.1, 1.0, 0.6, '#d6493c', RED_L, RED_R)
      box(c, cam, X + 12.7, Y + 22.7, 0.42, 0.1, 1.0, 0.6, '#d6493c', RED_L, RED_R)
      box(c, cam, X + 9.2, Y + 22.7, 0.95, 3.6, 0.1, 0.08, RED, RED_L, RED_R)
      box(c, cam, X + 9.2, Y + 23.6, 0.95, 3.6, 0.1, 0.08, RED, RED_L, RED_R)
    })
    const stalks: [number, number, number][] = [[2.0, 22.2, 3.4], [2.9, 23.0, 3.0], [1.6, 23.6, 3.6], [3.2, 24.2, 3.2], [2.3, 24.5, 3.4]]
    stalks.forEach(([bx, by, h], i) => add(X + bx, Y + by, c => bamboo(c, cam, X + bx, Y + by, h, t, i)))
    add(X + 6.4, Y + 24.2, c => chochin(c, cam, X + 6.4, Y + 24.2, 1.8, t, 5))
  }
  if (z.kind === 'lounge' && z.id !== 'zen' && z.id !== 'bienestar') {
    for (let i = 0; i < 3; i++) add(z.x + 2 + i * 5, z.y + 6.5, c => box(c, cam, z.x + 1 + i * 5, z.y + 6, 0, 3, 1.1, 0.5, '#2f6b5c', '#1d4a3f', '#245a4c'))
  }
  if (z.kind === 'games') {
    add(z.x + 8, z.y + 8, c => {
      box(c, cam, z.x + 5, z.y + 6.5, 0, 6, 3, 0.7, '#1f6b3a', '#134425', '#18552e')
      box(c, cam, z.x + 7.9, z.y + 6.5, 0.7, 0.2, 3, 0.35, '#ffffff', '#cfcfcf', '#e0e0e0')
    })
    add(z.x + 3, z.y + 3, c => box(c, cam, z.x + 2, z.y + 2, 0, 3, 1.4, 0.7, '#7a4b2a', '#4d2f19', '#623c21'))
  }
  if (z.kind === 'cafe') {
    add(z.x + 4, z.y + 1.2, c => box(c, cam, z.x + 1, z.y + 0.6, 0, 10, 1, 0.8, '#5a4636', '#3a2c21', '#463527'))
    for (let i = 0; i < 4; i++) add(z.x + 3 + i * 3.4, z.y + 4.5, c => box(c, cam, z.x + 2.4 + i * 3.4, z.y + 4, 0, 1.2, 1.2, 0.6, '#caa57a', '#8a6b48', '#a07e57'))
  }
  if (z.kind === 'gym') {
    for (let i = 0; i < 5; i++) add(z.x + 2 + i * 3.2, z.y + 3, c => box(c, cam, z.x + 1.4 + i * 3.2, z.y + 2.5, 0, 1.6, 0.9, 0.9, '#3a3f44', '#1b1f23', '#262b2f'))
    add(z.x + 14, z.y + 5.5, c => box(c, cam, z.x + 12.5, z.y + 5, 0, 3, 1.2, 0.3, '#ff7a7a', '#a64d4d', '#c25c5c'))
    // Dojo: tatami de combate, sacos, makiwara, taiko, armero de bokken, kettlebells y farolillos.
    under(c => {
      flat(c, cam, X + 2, Y + 8, 8, 6, '#2f5f93', '#17304d')
      flat(c, cam, X + 3, Y + 9, 6, 4, '#b8402f', '#6e2118', 0.03)
      flatOval(c, cam, X + 6, Y + 11, 0.7, 0.7, '#f4f1e8', undefined, 0.04)
    })
    add(X + 9, Y + 0.9, c => scroll(c, cam, X + 9, Y + 0.9, '道', '#1f2b4d', '#f4f1e8'))
    add(X + 5, Y + 7.2, c => chochin(c, cam, X + 5, Y + 7.2, 1.9, t, 1))
    add(X + 12, Y + 7.2, c => chochin(c, cam, X + 12, Y + 7.2, 1.9, t, 2))
    add(X + 16.6, Y + 5.4, c => chochin(c, cam, X + 16.6, Y + 5.4, 1.9, t, 3))
    add(X + 11, Y + 9.3, c => {
      box(c, cam, X + 10.9, Y + 9.0, 0, 0.22, 0.22, 2.6, WOOD, WOOD_L, WOOD_R)
      box(c, cam, X + 17.1, Y + 9.0, 0, 0.22, 0.22, 2.6, WOOD, WOOD_L, WOOD_R)
      box(c, cam, X + 10.9, Y + 9.0, 2.55, 6.4, 0.22, 0.14, WOOD, WOOD_L, WOOD_R)
    })
    for (let i = 0; i < 3; i++) {
      const bx = X + 12.2 + i * 2.3
      const by = Y + 9.2
      add(bx + 1, by + 1, c => {
        const sw = Math.sin(t / 900 + i * 1.3) * 0.22
        line(c, cam, [bx, by, 2.55], [bx, by + sw, 2.1], '#555', 1.5)
        cyl(c, cam, bx, by + sw, 0.65, 0.3, 1.45, '#a8322a', '#7a1f1a')
        cyl(c, cam, bx, by + sw, 2.0, 0.31, 0.1, '#333', '#1a1a1a')
        cyl(c, cam, bx, by + sw, 0.6, 0.31, 0.1, '#333', '#1a1a1a')
      })
    }
    add(X + 16.5, Y + 12.6, c => {
      box(c, cam, X + 16.3, Y + 12.4, 0, 0.35, 0.35, 1.6, WOOD, WOOD_L, WOOD_R)
      box(c, cam, X + 16.25, Y + 12.35, 0.9, 0.45, 0.45, 0.4, '#e8d9b0', '#c9b98a', '#d8c898')
    })
    for (let i = 0; i < 2; i++) {
      const dx = X + 12.6 + i * 2.3
      const dy = Y + 12.7
      add(dx, dy, c => {
        cyl(c, cam, dx, dy, 0, 0.7, 1.0, '#ead9ae', '#7b2d1d')
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2
          blob(c, cam, dx + Math.cos(a) * 0.6, dy + Math.sin(a) * 0.6, 1.0, 0.05, '#c9a24a')
        }
      })
    }
    add(X + 1.8, Y + 6.6, c => {
      box(c, cam, X + 0.8, Y + 6.2, 0, 2.6, 0.5, 0.18, DARK_WOOD, '#3a2519', '#47301f')
      for (let k = 0; k < 5; k++) box(c, cam, X + 1.0 + k * 0.45, Y + 6.35, 0.18, 0.1, 0.1, 1.5, '#d8b27a', '#9a7b4d', '#b8935d')
      box(c, cam, X + 0.8, Y + 6.2, 1.5, 2.6, 0.12, 0.1, DARK_WOOD, '#3a2519', '#47301f')
    })
    for (let i = 0; i < 4; i++) {
      const kx = X + 11 + i * 1.3
      add(kx, Y + 6.9, c => {
        blob(c, cam, kx, Y + 6.9, 0.33, 0.28, '#2a2d30', '#44494d')
        line(c, cam, [kx - 0.2, Y + 6.9, 0.7], [kx + 0.2, Y + 6.9, 0.7], '#2a2d30', 3)
      })
    }
    add(X + 16.6, Y + 1.6, c => bonsai(c, cam, X + 16.6, Y + 1.6))
  }
  return items
}

export function plantAt(x: number, y: number, cam: Cam): Item {
  return { depth: x + y, draw: c => box(c, cam, x - 0.25, y - 0.25, 0, 0.5, 0.5, 0.9, '#2f8f3a', '#1d5c26', '#257030') }
}
