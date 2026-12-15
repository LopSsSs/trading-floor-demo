import type { World, Agent } from './world'
import { BREAK_LINES, DOORS, FLAVOR, pathTo, randomPointIn, zoneById } from './layout'

const SPEED = 1.9
const BREAK_ZONES = ['cafe', 'gimnasio', 'bienestar']

function bubblesActive(w: World, now: number): number {
  let n = 0
  for (const a of w.agents) if (a.bubbleUntil > now) n++
  return n
}

function goTo(a: Agent, x: number, y: number) {
  a.path = pathTo(a.x, a.y, x, y)
  a.state = 'walk'
}

function arrive(w: World, a: Agent, now: number) {
  if (a.goingBreak) { a.state = 'rest'; a.until = now + 6000 + w.rng() * 14000 }
  else { a.state = 'sit'; a.until = now + 8000 + w.rng() * 25000 }
}

export function tickAgents(w: World, dt: number) {
  if (w.status === 'paused' || w.status === 'loading') return
  const now = Date.now()
  const bubbles = bubblesActive(w, now)
  for (const a of w.agents) {
    // Los puestos de las naves grandes (2.000) no caminan ni descansan: quietos en su mesa, trabajando.
    if (a.farm) { a.active = w.ready && a.idx < w.hc(a.dept); continue }
    const want = w.ready && a.idx < w.hc(a.dept)
    if (want && !a.active) {
      // Nuevo puesto: entra por la puerta del departamento y camina a su mesa.
      const d = DOORS.find(x => x.a === a.zone || x.b === a.zone)
      a.active = true
      a.goingBreak = false
      if (d) { a.x = d.x; a.y = d.y }
      goTo(a, a.deskX, a.deskY + 0.8)
      continue
    }
    if (!want && a.active && w.ready) { a.active = false; continue }
    if (!a.active) continue
    if (a.state === 'walk') {
      const t = a.path[0]
      if (!t) { arrive(w, a, now); continue }
      const dx = t.x - a.x
      const dy = t.y - a.y
      const d = Math.hypot(dx, dy)
      const step = SPEED * dt
      if (d <= step) {
        a.x = t.x
        a.y = t.y
        a.path.shift()
        if (!a.path.length) arrive(w, a, now)
      } else {
        a.x += (dx / d) * step
        a.y += (dy / d) * step
      }
    } else if (a.state === 'sit') {
      if (w.status === 'rest') {
        const z = zoneById(BREAK_ZONES[Math.floor(w.rng() * 3)])
        const p = randomPointIn(z, w.rng)
        a.goingBreak = true
        goTo(a, p.x, p.y)
      } else if (now > a.until) {
        if (w.rng() < 0.28 && a.dept !== 'bienestar') {
          const z = zoneById(BREAK_ZONES[Math.floor(w.rng() * 2)])
          const p = randomPointIn(z, w.rng)
          a.goingBreak = true
          goTo(a, p.x, p.y)
          if (bubbles < 5) w.say(a, BREAK_LINES[Math.floor(w.rng() * BREAK_LINES.length)])
        } else {
          a.until = now + 8000 + w.rng() * 25000
          const lines = FLAVOR[a.dept]
          if (lines && bubbles < 4 && w.rng() < 0.18) w.say(a, lines[Math.floor(w.rng() * lines.length)])
        }
      }
    } else if (a.state === 'rest') {
      if (now > a.until && w.status !== 'rest') {
        a.goingBreak = false
        goTo(a, a.deskX, a.deskY + 0.8)
      }
    }
  }
}
