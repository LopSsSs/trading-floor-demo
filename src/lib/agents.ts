import { PROMO_N, dutyLabel, labAgentId, recPf, shardOf } from './types'
import type { ClosedTrade, LiveStrat, Position } from './types'
import type { Agent, LogItem, World } from './world'
import { ZONES, logDept } from './layout'

/** Numero de puesto con el que el servidor firma los informes de este agente. */
const seatKey = (a: Agent) => a.idx
/** Informes publicados por este puesto, los mas recientes primero. */
export const seatLogs = (w: World, a: Agent): LogItem[] => w.log.filter(l => l.dept === logDept(a.dept) && l.agent === seatKey(a))
/** El trabajo concreto del puesto (ver duties.ts). */
export const dutyOf = (a: Agent): string => dutyLabel(a.dept, a.idx)

/** La estrategia que lleva un agente (sala de trading o I+D) y su posicion abierta, si la tiene. */
export interface Own { s: LiveStrat; where: 'sala' | 'id'; pos?: Position }

const n2 = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 2, minimumFractionDigits: 2 })
export const eur = (n: number) => (n >= 0 ? '+' : '') + n2(n) + ' €'
export const pct = (n: number, d = 1) => n.toLocaleString('es-ES', { maximumFractionDigits: d, minimumFractionDigits: d }) + ' %'
const dec = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 1 })
/** Nombre del departamento (si ocupa varias salas, sin la letra de la sala). */
export const deptLabel = (id: string) => ((ZONES.find(z => (z.dept ?? z.id) === id) || { label: id }).label).split(' · ')[0]

/** Solo los puestos de la sala de trading y de I+D llevan estrategia; el resto son departamentos de apoyo. */
export function strategyOf(w: World, a: Agent): Own | null {
  if (a.dept === 'trading') {
    const s = w.library.find(l => l.agentId === a.idx)
    return s ? { s, where: 'sala', pos: w.positions.find(p => p.stratId === s.id) } : null
  }
  // Incubadora: zona I+D (puestos 0-29; del 30 al 33 son de investigacion) e Incubadora I+D 2 (800). El estado solo trae las 60 mejores:
  // el resto se pide al abrir la ficha (w.labExtra).
  if ((a.dept === 'id' && a.idx < 30) || a.dept === 'id2') {
    const aid = labAgentId(a.dept, a.idx)
    const s = w.lab.strats.find(l => l.agentId === aid)
    if (s) return { s, where: 'id', pos: w.lab.pos.find(p => p.stratId === s.id) }
    const x = w.labExtra.get(aid)
    return x ? { s: x.s, where: 'id', pos: x.p[0] } : null
  }
  return null
}

/** Numeros reales de un probador de la Granja: su rincon, pruebas hechas y aprobadas. */
export function farmOf(w: World, a: Agent): { asset: string; tf: string; family: string; copy: number; tested: number; passed: number } | null {
  if (a.dept !== 'granja') return null
  const sh = shardOf(a.idx)
  return { ...sh, tested: w.farm ? w.farm.t[a.idx] || 0 : 0, passed: w.farm ? w.farm.p[a.idx] || 0 : 0 }
}

export interface Results {
  n: number; wins: number; losses: number; win: number; pf: number
  pnl: number; open: number; total: number; ret: number; today: number
}

/** Resultado real de la estrategia: operaciones cerradas, acierto, euros y % sobre el capital de su cuenta. */
export function resultsOf(w: World, o: Own): Results {
  const r = o.s.rec
  const base = o.where === 'sala' ? w.capital0 : w.lab.capital0
  const px = o.pos ? w.prices[o.pos.asset] || o.pos.entry : 0
  const open = o.pos ? o.pos.side * (px - o.pos.entry) * o.pos.qty : 0
  const n = r ? r.n : 0
  const pnl = r ? r.pnl : 0
  const today = new Date().toISOString().slice(0, 10)
  return {
    n, wins: r ? r.w : 0, losses: r ? r.n - r.w : 0, win: r && n ? (r.w / n) * 100 : 0, pf: r ? recPf(r) : 0,
    pnl, open, total: pnl + open, ret: base ? ((pnl + open) / base) * 100 : 0,
    today: (r && r.day === today ? r.dayPnl : 0) + open,
  }
}

/** Parametros de la estrategia en palabras (los mismos que usa el motor). */
export function paramsText(s: LiveStrat): string {
  const p = s.p
  switch (s.family) {
    case 'sma': return 'compra cuando la media de ' + p.fast + ' velas cruza por encima de la de ' + p.slow + ' (y vende al revés)'
    case 'rsi': return 'RSI de ' + p.period + ' velas: compra bajo ' + p.low + ', vende sobre ' + p.high + ' y sale al volver a 50'
    case 'donchian': return 'rompe el máximo o mínimo de las últimas ' + p.n + ' velas y sale al romper el extremo contrario de las últimas ' + Math.max(3, Math.round(p.n / 2))
    case 'macd': return 'MACD ' + p.fast + '/' + p.slow + '/' + p.sig + ': sigue la tendencia cuando el histograma cambia de signo'
    case 'boll': return 'Bollinger de ' + p.n + ' velas a ' + dec(p.k / 10) + ' desviaciones: compra bajo la banda inferior, vende sobre la superior'
    case 'roc': return 'impulso de ' + p.n + ' velas: entra cuando se mueve más de un ' + dec(p.th / 10) + ' % (arriba o abajo) y sale cuando el impulso cambia de signo'
  }
  return s.name
}

const sideTxt = (t: ClosedTrade) => (t.side === 1 ? 'largo' : 'corto')
const when = (ms: number) => new Date(ms).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

/** Personalidad del agente para Gemini (las reglas de honestidad las anade el servidor). */
export function personaOf(a: Agent, o: Own | null): string {
  const base = 'Eres ' + a.name + ', ' + a.role + ' del departamento ' + deptLabel(a.dept) + ' de Trading Floor, una oficina de agentes de IA que prueban estrategias y operan con dinero ficticio sobre precios reales de criptomonedas. Hablas con David, el dueño de la oficina.'
  if (!o) return base + ' No llevas una estrategia propia de trading: tu trabajo concreto es «' + dutyOf(a) + '». Responde desde ese puesto y, si te preguntan por operaciones, di que las llevan los agentes de la sala de trading y de I+D.'
  return base + ' Llevas tu propia estrategia («' + o.s.name + '» en ' + o.s.asset + ' ' + o.s.tf + ') y respondes de ella con tus propios números: cuántas operaciones cerraste, cuántas ganaste, tu resultado y tu posición actual.'
}

/** Datos reales de este agente que se mandan a Gemini junto a la pregunta (lo primero que lee, antes de la oficina). */
export function factsOf(w: World, a: Agent, o: Own | null, trades: { t: ClosedTrade }[]): string {
  const L: string[] = []
  L.push('TU FICHA: ' + a.name + ' · ' + deptLabel(a.dept) + ' · ' + a.role)
  if (!o) {
    const mios = seatLogs(w, a).slice(0, 5).map(l => l.text)
    const tareas = w.log.filter(l => l.dept === logDept(a.dept) && l.agent !== seatKey(a)).slice(0, 5).map(l => l.text)
    const fm = farmOf(w, a)
    if (fm) L.push('TUS NÚMEROS REALES: eres probador de la Granja, tu rincón es «' + fm.family + '» en ' + fm.asset.replace('EUR', '') + ' ' + fm.tf + ' (probador nº ' + (fm.copy + 1) + ' de ese rincón). Llevas ' + fm.tested + ' pruebas hechas y ' + fm.passed + ' aprobadas' + (fm.tested ? ' (' + ((fm.passed / fm.tested) * 100).toFixed(1).replace('.', ',') + ' %)' : '') + '. Tu trabajo: generar estrategias de ese rincón y probarlas en tres tramos con comisiones; las que pasan van a la incubadora.')
    L.push('Sin estrategia propia. Tu puesto: ' + dutyOf(a) + '. Tus últimos informes: ' + (mios.join(' | ') || 'aún no has publicado ninguno desde que se abrió esta pantalla'))
    L.push('Otras tareas de tu departamento: ' + (tareas.join(' | ') || 'ninguna todavía'))
    return L.join('\n')
  }
  const r = resultsOf(w, o)
  const base = o.where === 'sala' ? w.capital0 : w.lab.capital0
  const ev = o.s.ev
  L.push('Estrategia: ' + o.s.name + ' en ' + o.s.asset + ' marco ' + o.s.tf + ' (' + paramsText(o.s) + '). Stop de ' + o.s.stopAtr + ' ATR. Estás en: ' + (o.where === 'sala' ? 'la sala de trading (cuenta de ' + n2(base) + ' EUR)' : 'I+D (incubadora con cuenta aparte de ' + n2(base) + ' EUR y riesgo del 0,25 %; sube a la sala con ' + PROMO_N + ' operaciones, ganando y con factor de beneficio de 1,3 o más)') + '.')
  L.push('Resultado real: ' + r.n + ' operaciones cerradas (' + r.wins + ' ganadoras, ' + r.losses + ' perdedoras), acierto ' + (r.n ? pct(r.win) : 'sin datos') + ', factor de beneficio ' + (r.n ? n2(r.pf) : 'sin datos') + ', resultado cerrado ' + eur(r.pnl) + ', rentabilidad ' + pct(r.ret, 2) + ' sobre la cuenta, hoy ' + eur(r.today) + '.' + (r.n < PROMO_N ? ' Muestra pequeña: aún no demuestra nada.' : ''))
  L.push('Pruebas antes de entrar: en el tramo ciego del backtest hizo ' + n2(ev.seg[2].ret) + ' % con factor ' + n2(ev.seg[2].pf) + ' y caída máxima ' + n2(ev.seg[2].maxDD) + ' %; gana en ' + ev.cross + ' de la cesta de referencia. El backtest no garantiza nada.')
  const p = o.pos
  L.push('Posición ahora: ' + (p ? (p.side === 1 ? 'LARGO' : 'CORTO') + ' desde ' + n2(p.entry) + ', stop ' + n2(p.stop) + ', resultado ahora ' + eur(r.open) : 'ninguna, esperando una señal nueva (solo entras al cerrar una vela con señal)') + '.')
  L.push('Tus últimas operaciones cerradas (' + trades.length + ' más recientes): ' + (trades.slice(0, 25).map(x => when(x.t.at) + ' ' + sideTxt(x.t) + ' ' + x.t.asset + ' ' + n2(x.t.entry) + '→' + n2(x.t.exit) + ' ' + eur(x.t.pnl) + ' (' + x.t.reason + ')').join('; ') || 'ninguna todavía'))
  return L.join('\n')
}
