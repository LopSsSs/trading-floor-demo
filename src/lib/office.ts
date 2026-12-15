import { ZONES, deptOf, deskSpots } from './layout'
import type { Zone } from './layout'
import { agentName } from './names'

export interface Agent {
  id: number
  name: string
  /** Departamento (para el servidor: informes, plantilla) y sala donde se sienta (un departamento puede tener varias salas). */
  dept: string
  zone: string
  role: string
  deskX: number
  deskY: number
  x: number
  y: number
  tx: number
  ty: number
  state: 'sit' | 'walk' | 'rest'
  until: number
  goingBreak: boolean
  path: { x: number; y: number }[]
  real: boolean
  idx: number
  active: boolean
  /** Puesto de una sala grande (Granja / Incubadora 2): fijo en su mesa, se dibuja con imagenes precalculadas y no camina. */
  farm: boolean
  bubble: string
  bubbleUntil: number
  xp: number
}

// Desde el 18-10-2026 todos los agentes tienen trabajo real (camisa roja): cada puesto firma informes con datos del servidor
// (ver duties.ts y seats.ts), asi que ya no hay agentes decorativos.

/** La oficina: quien hay en cada departamento, cuantos trabajan y quien habla. No sabe nada de trading. */
export class Office {
  agents: Agent[] = []
  byDept: Record<string, Agent[]> = {}
  realIds = new Set<number>()
  headcount: Record<string, number> = {}
  rng: () => number = () => Math.random()

  constructor() {
    let id = 0
    for (const z of ZONES) {
      const spots = deskSpots(z)
      const dept = deptOf(z)
      for (let i = 0; i < z.agents; i++) {
        const s = spots[i % spots.length]
        const a: Agent = {
          id, name: agentName(id), dept, zone: z.id, role: z.role, deskX: s.x, deskY: s.y, x: s.x, y: s.y + 0.8,
          tx: s.x, ty: s.y + 0.8, state: 'sit', until: Date.now() + 2000 + this.rng() * 20000,
          goingBreak: false, path: [], real: true, idx: (z.seatBase || 0) + i, active: false, farm: !!z.lite, bubble: '', bubbleUntil: 0, xp: 0,
        }
        this.agents.push(a)
        ;(this.byDept[dept] ||= []).push(a)
        id++
      }
    }
  }

  /** Plantilla activa de un departamento (la decide el servidor segun la carga real). Un departamento puede ocupar varias salas. */
  hc(dept: string): number {
    const cap = ZONES.filter(x => deptOf(x) === dept).reduce((s, x) => s + x.agents, 0)
    const v = this.headcount[dept]
    return Math.min(cap, v === undefined ? Math.min(cap, 3) : v)
  }

  /** Plantilla activa de una sala concreta (los puestos del departamento se reparten por salas en orden). */
  hcZone(z: Zone): number {
    return Math.max(0, Math.min(z.agents, this.hc(deptOf(z)) - (z.seatBase || 0)))
  }

  isReal(a: Agent): boolean { return a.real || this.realIds.has(a.id) }

  /** Agente por departamento y numero de puesto (el servidor guarda el puesto, no el id global). */
  agentOf(dept: string, idx: number): Agent | undefined { return (this.byDept[dept] || [])[idx] }

  /** Agente que cuenta un evento real del servidor. */
  pickReal(dept: string): Agent {
    const l = (this.byDept[dept] || []).filter(a => this.isReal(a))
    const pool = l.length ? l : (this.byDept[dept] || this.agents)
    return pool[Math.floor(this.rng() * pool.length)]
  }

  say(a: Agent, text: string, ms = 5500) {
    a.bubble = text
    a.bubbleUntil = Date.now() + ms
  }
}
