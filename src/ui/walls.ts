import { DOORS, DOOR_W, WALLS, type WallSeg } from '../lib/layout'
import { poly, project, type Cam } from './iso'
import type { Item } from './props'

const H_INNER = 1.55
const H_BACK = 2.6
const H_FRONT = 0.5
const LIME = 'rgba(182,255,59,0.75)'

/** Tramos de un muro sin los huecos de las puertas. */
function pieces(w: WallSeg): [number, number][] {
  const gaps = w.doors.map(d => [d - DOOR_W / 2, d + DOOR_W / 2]).sort((a, b) => a[0] - b[0])
  const out: [number, number][] = []
  let cur = w.from
  for (const g of gaps) {
    if (g[0] > cur) out.push([cur, g[0]])
    cur = g[1]
  }
  if (cur < w.to) out.push([cur, w.to])
  return out
}

function quad(cam: Cam, w: WallSeg, a: number, b: number, h: number): [number, number][] {
  const P = (u: number, z: number) => (w.orient === 'h' ? project(u, w.c, z, cam) : project(w.c, u, z, cam))
  return [P(a, 0), P(b, 0), P(b, h), P(a, h)]
}

export function buildWalls(cam: Cam): Item[] {
  const items: Item[] = []
  const lw = Math.max(1, 1.4 * cam.zoom)
  for (const w of WALLS) {
    const h = w.kind === 'back' ? H_BACK : w.kind === 'front' ? H_FRONT : H_INNER
    for (const [a0, b0] of pieces(w)) {
      const n = Math.max(1, Math.ceil((b0 - a0) / 2))
      for (let i = 0; i < n; i++) {
        const a = a0 + ((b0 - a0) * i) / n
        const b = a0 + ((b0 - a0) * (i + 1)) / n
        const mid = (a + b) / 2
        const depth = w.kind === 'back' ? -1000 : w.kind === 'front' ? 1000 : w.orient === 'h' ? mid + w.c : w.c + mid
        items.push({
          depth,
          draw: ctx => {
            const q = quad(cam, w, a, b, h)
            const inner = w.kind === 'inner'
            poly(ctx, q, inner ? 'rgba(168,192,182,0.62)' : w.kind === 'back' ? '#1a2024' : '#232a2f', undefined)
            const P = (u: number, z: number) => (w.orient === 'h' ? project(u, w.c, z, cam) : project(w.c, u, z, cam))
            ctx.strokeStyle = inner ? 'rgba(25,40,34,0.38)' : 'rgba(0,0,0,0.55)'
            ctx.lineWidth = Math.max(0.6, 0.9 * cam.zoom)
            const rows = Math.max(3, Math.round(h / 0.38))
            ctx.beginPath()
            for (let r = 1; r < rows; r++) {
              const z = (h * r) / rows
              const p0 = P(a, z)
              const p1 = P(b, z)
              ctx.moveTo(p0[0], p0[1])
              ctx.lineTo(p1[0], p1[1])
            }
            for (let r = 0; r < rows; r++) {
              const z0 = (h * r) / rows
              const z1 = (h * (r + 1)) / rows
              const off = (r % 2) * 0.5
              for (let u = Math.ceil(a - off) + off; u < b; u += 1) {
                if (u <= a + 0.01) continue
                const p0 = P(u, z0)
                const p1 = P(u, z1)
                ctx.moveTo(p0[0], p0[1])
                ctx.lineTo(p1[0], p1[1])
              }
            }
            ctx.stroke()
            ctx.strokeStyle = LIME
            ctx.lineWidth = lw * 1.4
            ctx.beginPath()
            ctx.moveTo(q[3][0], q[3][1])
            ctx.lineTo(q[2][0], q[2][1])
            ctx.stroke()
            ctx.strokeStyle = 'rgba(0,0,0,0.5)'
            ctx.lineWidth = lw
            ctx.beginPath()
            ctx.moveTo(q[0][0], q[0][1])
            ctx.lineTo(q[1][0], q[1][1])
            ctx.stroke()
          },
        })
      }
    }
  }
  for (const d of DOORS) {
    const w = WALLS.find(s => s.kind === 'inner' && s.doors.includes(d.orient === 'h' ? d.x : d.y) && (s.orient === 'h' ? s.c === d.y : s.c === d.x))
    if (!w) continue
    const along = w.orient === 'h' ? d.x : d.y
    for (const s of [-1, 1]) {
      const u = along + (s * DOOR_W) / 2
      items.push({
        depth: w.orient === 'h' ? u + w.c : w.c + u,
        draw: ctx => {
          const P = (zz: number) => (w.orient === 'h' ? project(u, w.c, zz, cam) : project(w.c, u, zz, cam))
          const a = P(0)
          const b = P(H_INNER)
          ctx.strokeStyle = '#0a0d0f'
          ctx.lineWidth = Math.max(2, 4 * cam.zoom)
          ctx.beginPath()
          ctx.moveTo(a[0], a[1])
          ctx.lineTo(b[0], b[1])
          ctx.stroke()
        },
      })
    }
  }
  return items
}
