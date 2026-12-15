import { MAP_H, MAP_W, ZONES, deptOf, deskSpots } from '../lib/layout'
import type { Zone } from '../lib/layout'
import type { Agent } from '../lib/office'
import type { World } from '../lib/world'
import { LAB_CORE_N } from '../lib/types'
import { floorText, poly, project, rgba, type Cam } from './iso'
import { buildProps, drawDesk, plantAt, type Item } from './props'
import { buildWalls } from './walls'


/** Rectangulo redondeado compatible con navegadores sin ctx.roundRect. */
function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const c = ctx as unknown as { roundRect?: (x: number, y: number, w: number, h: number, r: number) => void }
  if (typeof c.roundRect === 'function') { c.roundRect(x, y, w, h, r); return }
  const k = Math.min(r, w / 2, h / 2)
  ctx.moveTo(x + k, y)
  ctx.arcTo(x + w, y, x + w, y + h, k)
  ctx.arcTo(x + w, y + h, x, y + h, k)
  ctx.arcTo(x, y + h, x, y, k)
  ctx.arcTo(x, y, x + w, y, k)
  ctx.closePath()
}

const SKIN = ['#f2d3b8', '#e6b894', '#c98f67', '#8d5a3b', '#f7e2cf']

function drawAgent(ctx: CanvasRenderingContext2D, cam: Cam, a: Agent, color: string, sel: boolean, t: number, real: boolean) {
  const [sx, sy] = project(a.x, a.y, 0, cam)
  const u = Math.max(5, 7 * cam.zoom)
  const bob = a.state === 'walk' ? Math.sin(t / 110 + a.id) * u * 0.12 : 0
  ctx.fillStyle = 'rgba(0,0,0,0.25)'
  ctx.beginPath()
  ctx.ellipse(sx, sy, u * 0.9, u * 0.4, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = real ? '#e53935' : a.state === 'rest' ? '#d7e8d0' : '#f1f3ee'
  ctx.beginPath()
  rr(ctx, sx - u * 0.55, sy - u * 2.0 + bob, u * 1.1, u * 1.9, u * 0.4)
  ctx.fill()
  ctx.fillStyle = SKIN[a.id % SKIN.length]
  ctx.beginPath()
  ctx.arc(sx, sy - u * 2.45 + bob, u * 0.55, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#1b1f22'
  ctx.beginPath()
  ctx.arc(sx, sy - u * 2.62 + bob, u * 0.56, Math.PI, 0)
  ctx.fill()
  ctx.fillStyle = color
  ctx.fillRect(sx - u * 0.18, sy - u * 1.5 + bob, u * 0.36, u * 0.6)
  if (sel) {
    ctx.strokeStyle = '#b6ff3b'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(sx, sy - u * 1.4, u * 1.9, 0, Math.PI * 2)
    ctx.stroke()
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w } else cur = test
  }
  if (cur) lines.push(cur)
  return lines.slice(0, 3)
}

function drawBubble(ctx: CanvasRenderingContext2D, cam: Cam, a: Agent) {
  const [sx, sy] = project(a.x, a.y, 0, cam)
  const u = Math.max(5, 7 * cam.zoom)
  const fs = Math.max(10, 11.5 * Math.min(cam.zoom, 1.4))
  ctx.font = '700 ' + fs + 'px Arial, sans-serif'
  const lines = wrap(ctx, a.bubble, fs * 14)
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 14
  const h = lines.length * fs * 1.25 + 10
  const bx = sx - w / 2
  const by = sy - u * 3.4 - h
  ctx.fillStyle = 'rgba(14,17,19,0.94)'
  ctx.strokeStyle = 'rgba(182,255,59,0.45)'
  ctx.lineWidth = 1
  ctx.beginPath()
  rr(ctx, bx, by, w, h, 8)
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(sx - 5, by + h)
  ctx.lineTo(sx + 5, by + h)
  ctx.lineTo(sx, by + h + 6)
  ctx.fill()
  ctx.fillStyle = '#f4f6f0'
  ctx.textBaseline = 'top'
  lines.forEach((l, i) => ctx.fillText(l, bx + 7, by + 5 + i * fs * 1.25))
}

export function fitCam(wd: number, ht: number): Cam {
  const maxX = (MAP_W * 44) / 2
  const minX = -(MAP_H * 44) / 2
  const maxY = ((MAP_W + MAP_H) * 22) / 2
  const fit = Math.min(wd / (maxX - minX + 60), ht / (maxY + 60))
  const zoom = Math.max(fit, 0.15)
  // Centra el plano entero (su punto medio en pantalla), sea cual sea su tamaño.
  const [cx, cy] = project(MAP_W / 2, MAP_H / 2, 0, { zoom: 1, ox: 0, oy: 0 })
  return { zoom, ox: wd / 2 - cx * zoom, oy: ht / 2 - cy * zoom }
}

function drawZones(ctx: CanvasRenderingContext2D, cam: Cam, zc: Record<string, string>) {
  for (const z of ZONES) {
    zc[z.id] = z.color
    const P = (x: number, y: number) => project(x, y, 0, cam)
    const c = [P(z.x, z.y), P(z.x + z.w, z.y), P(z.x + z.w, z.y + z.h), P(z.x, z.y + z.h)] as [number, number][]
    poly(ctx, c, z.floor ?? (z.dark ? '#14191c' : '#e8ebe3'))
    ctx.strokeStyle = z.dark ? rgba(z.color, 0.12) : 'rgba(0,0,0,0.07)'
    ctx.lineWidth = 1
    for (let i = 2; i < z.w; i += 2) { const a = P(z.x + i, z.y), b = P(z.x + i, z.y + z.h); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke() }
    for (let j = 2; j < z.h; j += 2) { const a = P(z.x, z.y + j), b = P(z.x + z.w, z.y + j); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke() }
    poly(ctx, c, undefined, '#050607', Math.max(3, 5 * cam.zoom))
    poly(ctx, c, undefined, rgba(z.color, 0.9), Math.max(1, 1.6 * cam.zoom))
  }
}

/**
 * Nombre de cada sala pintado en el suelo (en perspectiva). Se dibuja despues de mesas, agentes y muros,
 * con un contorno del color del suelo, para que nunca quede tapado.
 */
function drawLabels(ctx: CanvasRenderingContext2D, cam: Cam) {
  ctx.font = '800 1px Arial, sans-serif'
  for (const z of ZONES) {
    const fill = z.dark ? rgba(z.color, 0.95) : 'rgba(12,18,20,0.85)'
    const halo = z.dark ? 'rgba(20,25,28,0.9)' : 'rgba(232,235,227,0.92)'
    const maxW = z.w - 2
    // En la franja delantera de la sala, que suele estar libre de mesas.
    const y = z.y + z.h - 0.6
    const words = z.label.split(' ')
    const one = Math.min(1.5, maxW / ctx.measureText(z.label).width)
    if (one >= 0.95 || words.length < 2) {
      floorText(ctx, cam, z.label, z.x + 1, y, maxW, 1.5, fill, halo)
      continue
    }
    // Nombre largo en sala estrecha: dos lineas lo mas parecidas posible, para que no quede diminuto.
    let best = 1
    let bestW = Infinity
    for (let i = 1; i < words.length; i++) {
      const w = Math.max(ctx.measureText(words.slice(0, i).join(' ')).width, ctx.measureText(words.slice(i).join(' ')).width)
      if (w < bestW) { bestW = w; best = i }
    }
    const s = Math.min(1.3, maxW / bestW)
    floorText(ctx, cam, words.slice(0, best).join(' '), z.x + 1, y - s * 1.1, maxW, s, fill, halo)
    floorText(ctx, cam, words.slice(best).join(' '), z.x + 1, y, maxW, s, fill, halo)
    ctx.font = '800 1px Arial, sans-serif'
  }
}

/** Color de un puesto de las naves segun lo que esta haciendo de verdad (los datos vienen del motor). */
function seatColor(w: World, a: Agent, now: number): string {
  const fl = w.flash.get(a.id)
  if (fl && fl > now) return '#b6ff3b' // acaba de hacer algo notable (candidata aprobada...)
  if (a.dept === 'granja') return w.farm && w.farm.p[a.idx] > 0 ? '#ff9f43' : '#c24a3f' // naranja: ya ha encontrado alguna candidata
  const s = w.labSum.get(a.idx + LAB_CORE_N)
  if (!s) return '#41525a' // puesto libre: espera una candidata
  if (s[2]) return '#ffd84d' // lista para subir a la sala
  if (s[0] > 0.5) return '#2fd37a' // gana
  if (s[0] < -0.5) return '#e5534b' // pierde
  return '#7fb2c2' // sin resultado todavia
}

// --- Salas grandes (Granja e Incubadora I+D 2): MISMA mesa, monitor, silla y persona que las demas salas ---
// Con 2.000 mesas, dibujarlas con el codigo normal en cada fotograma seria muy pesado. Se dibuja UNA mesa con su persona (5 tonos de piel)
// por cada nivel de zoom y color de sala, y despues se estampa en cada puesto (una operacion por mesa). Solo se estampan las que se ven.
interface Sprite { c: HTMLCanvasElement; ox: number; oy: number; w: number; h: number }
const spriteCache = new Map<string, Sprite[]>()
const LEVELS = [0.15, 0.2, 0.28, 0.4, 0.56, 0.8, 1.1, 1.6, 2.2, 3.2]
const levelFor = (z: number) => LEVELS.reduce((b, l) => (Math.abs(Math.log(l / z)) < Math.abs(Math.log(b / z)) ? l : b), LEVELS[0])

function sprites(color: string, zoom: number): Sprite[] {
  const B = levelFor(zoom)
  const key = color + '|' + B
  const hit = spriteCache.get(key)
  if (hit) return hit
  if (spriteCache.size > 40) spriteCache.clear()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const cam: Cam = { zoom: B, ox: 0, oy: 0 }
  const out: Sprite[] = []
  for (let k = 0; k < SKIN.length; k++) {
    const w = Math.ceil(104 * B + 16)
    const h = Math.ceil(68 * B + 16)
    const ox = 52 * B + 8
    const oy = 40 * B + 8
    const c = document.createElement('canvas')
    c.width = Math.ceil(w * dpr)
    c.height = Math.ceil(h * dpr)
    const g = c.getContext('2d') as CanvasRenderingContext2D
    g.scale(dpr, dpr)
    g.translate(ox, oy)
    drawDesk(g, cam, 0, 0, color, 0.7)
    // La persona sentada en su silla: la misma figura que en el resto de salas (silla en y+0.8).
    drawAgent(g, cam, { id: k, x: 0, y: 0.8, state: 'sit' } as Agent, color, false, 0, true)
    out.push({ c, ox, oy, w, h })
  }
  spriteCache.set(key, out)
  return out
}

/** Una sala grande: una fila de mesas por elemento (se ordenan con muros y demas como el resto de la oficina). */
function buildLite(z: Zone, cam: Cam, w: World, selId: number | null, wd: number, ht: number): Item[] {
  const spots = deskSpots(z)
  const base = z.seatBase || 0
  const list = w.byDept[deptOf(z)] || []
  const sp = sprites(z.color, cam.zoom)
  const k = cam.zoom / levelFor(cam.zoom)
  const cols = z.cols as number
  const rows = Math.ceil(z.agents / cols)
  const u = Math.max(5, 7 * cam.zoom)
  const items: Item[] = []
  for (let r = 0; r < rows; r++) {
    const i0 = r * cols
    const mid = spots[Math.min(i0 + (cols >> 1), spots.length - 1)]
    items.push({
      depth: mid.x + mid.y,
      draw: ctx => {
        const now = Date.now()
        for (let c = 0; c < cols; c++) {
          const i = i0 + c
          if (i >= z.agents) break
          const a = list[base + i]
          if (!a || !a.active) continue
          const s = spots[i]
          const [sx, sy] = project(s.x, s.y, 0, cam)
          if (sx < -70 || sx > wd + 70 || sy < -90 || sy > ht + 60) continue
          const img = sp[a.id % sp.length]
          ctx.drawImage(img.c, sx - img.ox * k, sy - img.oy * k, img.w * k, img.h * k)
          // Lo que esta pasando de verdad con este puesto (datos del motor) se ve en su corbata.
          const [px, py] = project(a.x, a.y, 0, cam)
          const fl = w.flash.size ? w.flash.get(a.id) : undefined
          if (fl && fl > now) { ctx.fillStyle = 'rgba(182,255,59,0.3)'; ctx.beginPath(); ctx.arc(px, py - u * 1.2, u * 1.9, 0, Math.PI * 2); ctx.fill() }
          ctx.fillStyle = seatColor(w, a, now)
          ctx.fillRect(px - u * 0.24, py - u * 1.55, u * 0.48, u * 0.75)
          if (a.id === selId) { ctx.strokeStyle = '#b6ff3b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py - u * 1.4, u * 1.9, 0, Math.PI * 2); ctx.stroke() }
        }
      },
    })
  }
  return items
}

export function drawFloor(ctx: CanvasRenderingContext2D, w: World, cam: Cam, t: number, selId: number | null, wd: number, ht: number) {
  ctx.fillStyle = '#080a0c'
  ctx.fillRect(0, 0, wd, ht)
  const zc: Record<string, string> = {}
  drawZones(ctx, cam, zc)
  const items: Item[] = []
  for (const z of ZONES) {
    // Las salas grandes (Granja, Incubadora 2) usan mesas precalculadas con el mismo dibujo; el resto, el dibujo normal.
    if (z.lite) items.push(...buildLite(z, cam, w, selId, wd, ht))
    else items.push(...buildProps(z, cam, t, w.hcZone(z)))
    items.push(plantAt(z.x + 0.7, z.y + 0.7, cam))
  }
  for (const a of w.agents) {
    if (!a.active || a.farm) continue
    items.push({ depth: a.y + a.x + 0.01, draw: c => drawAgent(c, cam, a, zc[a.zone] || '#b6ff3b', a.id === selId, t, w.isReal(a)) })
  }
  items.push(...buildWalls(cam))
  items.sort((p, q) => p.depth - q.depth)
  for (const it of items) it.draw(ctx)
  drawLabels(ctx, cam)
  const now = Date.now()
  for (const a of w.agents) if (a.active && a.bubbleUntil > now && a.bubble) drawBubble(ctx, cam, a)
}
