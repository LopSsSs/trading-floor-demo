import type { ClosedTrade, Exchange, Feed, Lab, Limits, LiveStrat, Macro, Perf, Position, Press, Squad, SquadId, Stats } from './types'
import { DEFAULT_LIMITS, START_CAPITAL, emptyLab, emptyMacro, emptyPerf, emptyStats, equityOf } from './types'
import { Office } from './office'

export type { Agent } from './office'
/** agent = puesto que firma el mensaje dentro de su departamento (>= OWNER_MARK: el dueño de una estrategia). */
export interface LogItem { t: number; dept: string; text: string; agent?: number | null }
export type Status = 'loading' | 'running' | 'paused' | 'rest' | 'killed'

/**
 * Lo que ve la web: la oficina (heredada de Office) mas una copia del estado que calcula el servidor.
 * Solo sync.ts escribe aqui; el resto de la interfaz lee y se suscribe con subscribe().
 */
export class World extends Office {
  // Estado del servidor (tf_state, tf_library, tf_positions, tf_trades, tf_log, tf_daily)
  prices: Record<string, number> = {}
  library: LiveStrat[] = []
  positions: Position[] = []
  closed: ClosedTrade[] = []
  log: LogItem[] = []
  stats: Stats = emptyStats()
  perf: Perf = emptyPerf()
  status: Status = 'loading'
  regime = 'sin datos'
  limits: Limits = { ...DEFAULT_LIMITS }
  capital0 = START_CAPITAL
  balance = START_CAPITAL
  peak = START_CAPITAL
  dayStart = START_CAPITAL
  dailyBlocked = false
  macro: Macro = emptyMacro()
  feeds: Record<string, Feed> = {}
  lat = { binance: 0, db: 0, tick: 0 }
  mode: 'paper' | 'live' = 'paper'
  tradesTotal = 0
  startedAt = 0
  lastTick = 0
  equityHist: { t: number; v: number }[] = []
  change24: Record<string, number> = {}
  daily: { day: string; open: number; close: number }[] = []
  /** Incubadora de I+D (cuenta aparte). */
  lab: Lab = emptyLab()
  /** Departamentos de velas de 15 min (Relampago y Centella): sus agentes y resultados. Operan con la cuenta de la Sala. */
  squads: Partial<Record<SquadId, Squad>> = {}
  /** Ultimo repaso de Prensa e investigacion (tabla tf_press). */
  press: Press | null = null
  /** La sala repetida en el exchange de destino (OKX: precios y comisiones reales en EUR); null hasta la primera operacion. */
  ex: Exchange | null = null
  /** Granja de pruebas: pruebas (t) y aprobadas (p) de cada uno de sus 1.200 probadores. */
  farm: { t: number[]; p: number[] } | null = null
  /** Salud del servidor que mide el motor. */
  sys: { lag: number; memMB: number; rate: number; duty: number; farm: boolean; restarts: number } | null = null
  /** Resumen de TODOS los puestos de la incubadora: puesto (agentId) -> [resultado en €, posicion abierta, lista para subir]. */
  labSum = new Map<number, number[]>()
  /** Estrategias de la incubadora que no vienen en el estado (solo llegan las 60 mejores): se piden al abrir la ficha del agente. */
  labExtra = new Map<number, { s: LiveStrat; p: Position[]; at: number }>()
  /** Puestos que acaban de hacer algo notable (candidata aprobada...): agentId -> hasta cuando brillan en la nave. */
  flash = new Map<number, number>()

  // Conexion y carga
  loadMsg = 'Conectando con el servidor...'
  loadPct = 0
  lastLogId = 0
  online = false
  ready = false
  rt = false

  // Solo de esta pantalla
  chat: { who: 'tu' | 'ia'; text: string }[] = []

  listeners = new Set<() => void>()
  version = 0

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn)
    return () => { this.listeners.delete(fn) }
  }
  emit() { this.version++; this.listeners.forEach(f => f()) }

  equity(): number { return equityOf(this.balance, this.positions, this.prices) }
  get active(): boolean { return this.status === 'running' }
}

export const world = new World()
