import { fetchPrices } from './data'
import { world } from './world'
import type { ClosedTrade, LiveStrat, Position, Press } from './types'
import { ASSETS, OWNER_MARK, SQUAD_IDS, labDept, labSeat } from './types'
import type { Agent } from './world'
import { API, accessToken, expire } from './auth'

const headers = (): Record<string, string> => ({ Authorization: 'Bearer ' + accessToken() })

/** Llama a la API del motor. Si rechaza la sesion (token caducado) vuelve a pedir la contraseña. */
async function api(path: string, init?: { method: string; body: unknown }): Promise<any> {
  const r = await fetch(API + '/api/' + path, {
    method: init ? init.method : 'GET',
    headers: init ? { ...headers(), 'Content-Type': 'application/json' } : headers(),
    body: init ? JSON.stringify(init.body) : undefined,
  })
  if (r.status === 401) { expire(); throw new Error('sesion caducada') }
  if (!r.ok && r.status !== 200) {
    const j = await r.json().catch(() => null)
    if (j) return j
    throw new Error('HTTP ' + r.status)
  }
  return r.json()
}

let firstLoad = true

function activeBubbles(): number {
  const now = Date.now()
  let n = 0
  for (const a of world.agents) if (a.bubbleUntil > now) n++
  return n
}

/** Camisa roja: los dueños de estrategias de la sala y los agentes de I+D con estrategia. */
function markReal() {
  const w = world
  const ids = new Set<number>()
  for (const l of w.library) { const a = w.agentOf('trading', l.agentId); if (a) ids.add(a.id) }
  for (const l of w.lab.strats) { const a = w.agentOf(labDept(l.agentId), labSeat(l.agentId)); if (a) ids.add(a.id) }
  for (const sq of SQUAD_IDS) for (const s of w.squads[sq]?.strats || []) { const a = w.agentOf(sq, s.agentId); if (a) ids.add(a.id) }
  w.realIds = ids
}

function applyState(st: any) {
  const w = world
  if (!st || !st.limits) return
  w.status = st.status
  w.limits = st.limits
  w.balance = st.balance
  w.peak = st.peak
  w.dayStart = st.dayStart
  w.capital0 = st.capital0
  w.dailyBlocked = st.dailyBlocked
  w.stats = st.stats
  w.regime = st.regime
  w.lastTick = st.lastTick
  w.mode = st.mode || 'paper'
  w.tradesTotal = st.tradesTotal || 0
  w.startedAt = st.startedAt || 0
  if (st.macro) w.macro = st.macro
  if (st.feeds) w.feeds = st.feeds
  if (st.lat) w.lat = st.lat
  if (st.perf) w.perf = st.perf
  w.headcount = st.headcount || {}
  if (st.lab) {
    w.lab = st.lab
    // Resumen de TODOS los puestos de la incubadora (en strats solo vienen los 60 mejores).
    w.labSum = new Map((st.lab.sum || []).map((r: number[]) => [r[0], [r[1], r[2], r[3]]] as [number, number[]]))
  }
  if (st.squads) w.squads = st.squads
  if (st.farm) w.farm = st.farm
  if (st.sys) w.sys = st.sys
  if (st.ex) w.ex = st.ex
  markReal()
  // Los precios en directo llegan por WebSocket; del servidor solo se toman los que aun no hay.
  if (st.prices) w.prices = { ...st.prices, ...w.prices }
  if (!w.ready) {
    // Primera carga: todos los agentes activos aparecen ya en su mesa.
    for (const a of w.agents) {
      a.active = a.idx < w.hc(a.dept)
      a.x = a.deskX
      a.y = a.deskY + 0.8
      a.state = 'sit'
    }
    w.ready = true
  }
}

/** El agente que firma un mensaje: su puesto dentro del departamento o, con OWNER_MARK, el dueño de una estrategia. */
function speaker(dept: string, agent: number | null | undefined): Agent | undefined {
  if (agent === null || agent === undefined) return undefined
  if (agent >= OWNER_MARK) return world.agentOf(dept === 'id' ? 'id' : 'trading', agent - OWNER_MARK)
  return world.agentOf(dept, agent)
}

function addLog(r: { id: number; dept: string; text: string; agent: number | null }, speak: boolean) {
  const w = world
  if (r.id <= w.lastLogId) return
  w.lastLogId = r.id
  w.log.unshift({ t: Date.now(), dept: r.dept, text: r.text, agent: r.agent })
  if (w.log.length > 300) w.log.length = 300
  if (speak && activeBubbles() < 6) {
    // El servidor manda el numero de puesto dentro del departamento que firma el mensaje.
    const own = speaker(r.dept, r.agent)
    const a = own && own.active ? own : w.pickReal(r.dept)
    w.say(a, r.text, 6500)
  }
}

export async function pullTables() {
  const w = world
  const j = await api('tables')
  w.daily = (j.daily || []).map((r: { day: string; open: number; close: number }) => ({ day: r.day, open: Number(r.open), close: Number(r.close) }))
  w.library = (j.strategies || []) as LiveStrat[]
  markReal()
  w.positions = (j.positions || []) as Position[]
  // Las operaciones de I+D van en la misma tabla pero no son de la cartera principal.
  w.closed = ((j.trades || []) as ClosedTrade[]).filter(x => x.pool !== 'lab')
  w.emit()
}

export async function pull() {
  const w = world
  try {
    const [s, g, e, pr] = await Promise.all([
      api('state'),
      api(w.lastLogId ? 'log?after=' + w.lastLogId : 'log'),
      w.equityHist.length ? Promise.resolve(null) : api('equity'),
      api('press').catch(() => null),
    ])
    if (pr && pr.press) w.press = pr.press as Press
    const st = s && s.state
    if (st && st.limits) applyState(st)
    else if (w.status === 'loading') w.loadMsg = 'El servidor aún no ha arrancado. Espera un minuto.'
    await pullTables()
    const list = (g && g.rows ? g.rows : []) as { id: number; dept: string; text: string; agent: number | null }[]
    const rows = w.lastLogId ? list : list.slice().reverse()
    for (const r of rows) addLog(r, !firstLoad)
    if (e && e.rows && e.rows.length) w.equityHist = (e.rows as { at: string; equity: number }[]).slice().reverse().map(r => ({ t: new Date(r.at).getTime(), v: Number(r.equity) }))
    firstLoad = false
    w.online = true
    w.emit()
  } catch {
    w.online = false
    w.loadMsg = 'Sin conexión con el servidor. Reintento...'
    w.emit()
  }
}

// Las tablas (estrategias, posiciones, operaciones) se recargan como mucho cada 10 s y nada mientras la pestaña esta oculta.
const TABLES_EVERY = 10000
let debounce: ReturnType<typeof setTimeout> | null = null
let lastTables = 0
function refreshSoon() {
  if (debounce || document.hidden) return
  debounce = setTimeout(() => { debounce = null; lastTables = Date.now(); pullTables().catch(() => undefined) }, Math.max(250, lastTables + TABLES_EVERY - Date.now()))
}

/** Flujo en directo del motor (SSE): estado, mensajes nuevos, curva de capital y prensa. Se reconecta solo. */
function startRealtime() {
  const open = () => {
    const es = new EventSource(API + '/api/stream?token=' + encodeURIComponent(accessToken()))
    es.onopen = () => { world.rt = true }
    es.onerror = () => { world.rt = false }
    es.addEventListener('tick', ev => {
      const d = JSON.parse((ev as MessageEvent).data)
      if (d.state) applyState(d.state)
      for (const r of d.logs || []) addLog(r, true)
      if (d.equity) {
        // Mantiene ~400 puntos repartidos por todo el periodo: si el penúltimo es muy reciente, el último se sustituye
        const h = world.equityHist
        const pt = { t: new Date(d.equity.at).getTime(), v: Number(d.equity.equity) }
        const step = h.length > 1 ? (h[h.length - 1].t - h[0].t) / 400 : 0
        if (h.length > 1 && pt.t - h[h.length - 2].t < step) h[h.length - 1] = pt
        else h.push(pt)
      }
      world.online = true
      world.emit()
      if (d.state) refreshSoon()
    })
    // Probadores de la Granja que acaban de encontrar una candidata: brillan unos segundos en la nave.
    es.addEventListener('pulse', ev => {
      const d = JSON.parse((ev as MessageEvent).data) as { granja?: number[] }
      const until = Date.now() + 3500
      for (const i of d.granja || []) { const a = world.agentOf('granja', i); if (a) world.flash.set(a.id, until) }
      if (world.flash.size > 500) { const now = Date.now(); for (const [k, v] of world.flash) if (v < now) world.flash.delete(k) }
    })
    es.addEventListener('press', ev => { world.press = JSON.parse((ev as MessageEvent).data) as Press; world.emit() })
    es.addEventListener('reset', () => { world.lastLogId = 0; world.log = []; world.equityHist = []; pull() })
  }
  open()
}

// Precios en directo de OKX Europa (la misma fuente que el motor): canal 'tickers' de cada par XXX-EUR. Si un servidor falla se prueba el otro.
const WS_URLS = ['wss://wseea.okx.com:8443/ws/v5/public', 'wss://ws.okx.com:8443/ws/v5/public']
function startPrices() {
  let alive = 0
  let turn = 0
  const open = () => {
    const ws = new WebSocket(WS_URLS[turn++ % WS_URLS.length])
    ws.onopen = () => ws.send(JSON.stringify({ op: 'subscribe', args: ASSETS.map(a => ({ channel: 'tickers', instId: a.replace('EUR', '-EUR') })) }))
    ws.onmessage = ev => {
      const rows = (JSON.parse(ev.data) as { data?: { instId: string; last: string; open24h: string }[] }).data
      if (!rows) return
      alive = Date.now()
      const next = { ...world.prices }
      for (const t of rows) {
        const s = t.instId.replace('-', '')
        const last = Number(t.last)
        const open24 = Number(t.open24h)
        if (!(last > 0)) continue
        next[s] = last
        if (open24 > 0) world.change24[s] = ((last - open24) / open24) * 100
      }
      world.prices = next
    }
    ws.onclose = () => setTimeout(open, 3000)
    ws.onerror = () => ws.close()
  }
  open()
  setInterval(async () => {
    if (Date.now() - alive < 20000) return
    try { world.prices = await fetchPrices() } catch { /* se reintenta */ }
  }, 15000)
}

export async function sendControl(action: string, value?: Record<string, number>): Promise<string> {
  try {
    // La orden va firmada con la sesion: el servidor comprueba que es el usuario con acceso.
    const j = await api('control', { method: 'POST', body: { action, value } })
    if (!j.ok) {
      window.alert(j.error || 'Error')
      return j.error || 'error'
    }
    await pull()
    return 'ok'
  } catch {
    window.alert('No se pudo contactar con el servidor')
    return 'error'
  }
}

/** Pregunta libre a Iris (Gemini en el servidor, firmada con la sesion). */
export async function askAI(question: string, context: string, history: { who: 'tu' | 'ia'; text: string }[]): Promise<{ text: string } | { error: string }> {
  try {
    const j = await api('chat', { method: 'POST', body: { question, context, history } })
    return j.ok ? { text: j.text } : { error: j.error || 'Error' }
  } catch {
    return { error: 'No se pudo contactar con el servidor' }
  }
}

/** Operaciones cerradas de una estrategia (las mas recientes primero). El servidor guarda las ultimas 1.500 de todos los agentes. */
export async function fetchAgentTrades(stratId: string): Promise<{ id: number; t: ClosedTrade }[]> {
  const j = await api('agent-trades?stratId=' + encodeURIComponent(stratId))
  return (j.rows || []).map((r: { id: number; t: ClosedTrade }) => ({ id: r.id, t: r.t }))
}

/** Una estrategia de la incubadora por su numero (el estado solo trae las 60 mejores): se pide al abrir la ficha de un agente. */
export async function fetchLabSeat(agentId: number): Promise<void> {
  const j = await api('lab-seat?agentId=' + agentId)
  if (j && j.item && j.item.s) world.labExtra.set(agentId, { s: j.item.s as LiveStrat, p: (j.item.p || []) as Position[], at: Date.now() })
}

/** Pregunta a un agente concreto: Gemini en el servidor con su personalidad y sus datos reales. */
export async function askAgent(question: string, persona: string, context: string, history: { who: 'tu' | 'ia'; text: string }[]): Promise<{ text: string } | { error: string }> {
  try {
    const j = await api('chat', { method: 'POST', body: { question, persona, context, history } })
    return j.ok ? { text: j.text } : { error: j.error || 'Error' }
  } catch {
    return { error: 'No se pudo contactar con el servidor' }
  }
}

/** Abogado del diablo bajo demanda: los 5 principales argumentos bajistas contra una moneda. */
export async function askDevil(asset: string): Promise<{ text: string } | { error: string }> {
  try {
    const j = await api('devil', { method: 'POST', body: { asset } })
    return j.ok ? { text: j.text } : { error: j.error || 'Error' }
  } catch {
    return { error: 'No se pudo contactar con el servidor' }
  }
}

export function startSync() {
  pull()
  startRealtime()
  startPrices()
  // El flujo en directo ya empuja el estado, el registro y el patrimonio; esta lectura completa es solo la red de seguridad.
  setInterval(() => { if (!document.hidden) pull() }, 120000)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pull() })
}
