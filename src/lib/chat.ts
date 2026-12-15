import { DROP_EARLY_N, DROP_EARLY_PF, PROMO_N, PROMO_PF, TF_MS } from './types'
import type { World } from './world'

const n2 = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 2, minimumFractionDigits: 2 })
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

function minsToClose(tf: string): number {
  const ms = TF_MS[tf]
  return Math.ceil((ms - (Date.now() % ms)) / 60000)
}

/** Foto de los datos reales que se manda a la IA para que conteste sin inventar cifras. */
export function context(w: World): string {
  const eq = w.equity()
  const pnl = eq - w.capital0
  const L: string[] = []
  L.push('Estado: ' + w.status + ' · modo: ' + (w.mode === 'paper' ? 'simulado (dinero ficticio)' : w.mode) + ' · régimen BTC 4h: ' + w.regime)
  L.push('Capital inicial ' + n2(w.capital0) + ' EUR · capital ahora ' + n2(eq) + ' EUR · resultado ' + n2(pnl) + ' EUR (' + n2((pnl / w.capital0) * 100) + ' %) · pico ' + n2(w.peak))
  L.push('Precios: ' + Object.entries(w.prices).map(([k, v]) => k + ' ' + v).join(', '))
  L.push('Posiciones abiertas (' + w.positions.length + '): ' + (w.positions.map(p => {
    const px = w.prices[p.asset] || p.entry
    return (p.side === 1 ? 'largo ' : 'corto ') + p.asset + ' entrada ' + n2(p.entry) + ' stop ' + n2(p.stop) + ' resultado ' + n2(p.side * (px - p.entry) * p.qty) + ' EUR'
  }).join('; ') || 'ninguna'))
  const lib = [...w.library].sort((a, b) => b.ev.score - a.ev.score)
  L.push('Estrategias aprobadas (' + lib.length + '), mejores: ' + (lib.slice(0, 8).map(l => l.name + ' ' + l.asset + ' ' + l.tf + ' puntuación ' + l.ev.score.toFixed(2) + ' tramo ciego ' + n2(l.ev.seg[2].ret) + ' %').join('; ') || 'ninguna'))
  const s = w.stats
  L.push('Sala de pruebas: ' + s.tested + ' ideas probadas, ' + s.passed + ' pasan. Motivos de descarte: ' + Object.entries(s.reasons).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => k + ' ' + v).join(', '))
  const p = w.perf
  L.push('Operaciones cerradas: ' + (p.wins + p.losses) + ' (ganadoras ' + p.wins + ', perdedoras ' + p.losses + ', ganado ' + n2(p.grossWin) + ', perdido ' + n2(p.grossLoss) + ')')
  L.push('Últimas operaciones: ' + JSON.stringify(w.closed.slice(-8)))
  const l = w.limits
  L.push('Límites: riesgo ' + (l.riskPct * 100).toFixed(1) + ' % por operación, pérdida diaria máx ' + (l.dailyLoss * 100).toFixed(1) + ' %, caída que apaga todo ' + (l.killDD * 100).toFixed(1) + ' %, máx por activo ' + (l.maxAsset * 100).toFixed(0) + ' %')
  L.push('Mercado: ' + JSON.stringify(w.macro))
  L.push('Plantilla de agentes: ' + JSON.stringify(w.headcount))
  L.push('Días: ' + JSON.stringify(w.daily.slice(-10)))
  L.push('Últimos mensajes de la oficina: ' + w.log.slice(-25).map(x => '[' + x.dept + '] ' + x.text).join(' | '))
  const lab = w.lab
  L.push('I+D (incubadora, cuenta aparte de ' + n2(lab.capital0) + ' EUR, riesgo 0,25 %): saldo ' + n2(lab.balance) + ' EUR, ' + lab.strats.length + '/30 agentes, ' + lab.pos.length + ' posiciones, ' + lab.tradesTotal + ' operaciones, ' + lab.promoted + ' ascensos, ' + lab.dropped + ' bajas. Sube a la sala con ' + PROMO_N + ' operaciones, ganando y factor >= ' + PROMO_PF + '; sale antes si a las ' + DROP_EARLY_N + ' operaciones su factor es < ' + DROP_EARLY_PF + '. Opera 19 monedas (datos de Binance, ejecución simulada en OKX en EUR).')
  const rk = [...w.library.map(s => ({ s, d: 'sala' })), ...lab.strats.map(s => ({ s, d: 'I+D' }))]
    .map(({ s, d }) => ({ d, s, pnl: s.rec ? s.rec.pnl : 0, n: s.rec ? s.rec.n : 0 })).sort((a, b) => b.pnl - a.pnl)
  L.push('Ranking por resultado cerrado: ' + rk.slice(0, 12).map((x, i) => (i + 1) + '. ' + (w.agentOf(x.d === 'sala' ? 'trading' : 'id', x.s.agentId)?.name || '?') + ' (' + x.d + ', ' + x.s.name + ' ' + x.s.asset + ' ' + x.s.tf + ', ' + x.n + ' ops, ' + n2(x.pnl) + ' EUR)').join('; '))
  const pr = w.press
  if (pr) {
    L.push('Prensa (repaso de las ' + new Date(pr.at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) + ', solo informa, no opera): ' + pr.summary)
    L.push('Sentimiento de noticias (-2 a +2): ' + Object.entries(pr.sent).map(([k, v]) => k + ' ' + v.s + ' (' + v.why + ')').join('; ') + '. Riesgos: ' + pr.risks.join('; '))
    L.push('Titulares: ' + pr.items.slice(0, 12).map(i => i.title).join(' | '))
  }
  L.push('Dinero real: bloqueado (exige 30 días, 100 operaciones, resultado positivo, caída menor del 8 % y un exchange conectado).')
  return L.join('\n')
}

export const QUICK =['¿Cómo vas?', '¿Tienes posición abierta?', '¿Cuándo es tu próxima señal?', '¿Qué has aprendido?', '¿Está validada?', '¿Qué reglas sigues?', '¿Miedo o codicia?', '¿Cuántos agentes hay?', '¿Quién va primero en el ranking?', '¿Qué dice la prensa hoy?', 'Haz de abogado del diablo sobre BTC']

export function ask(w: World, q: string): string {
  const t = norm(q)
  const eq = w.equity()
  const pnl = eq - w.capital0
  if (/como vas|resumen|estado|que tal/.test(t)) {
    return 'Capital simulado: ' + n2(eq) + ' EUR (' + (pnl >= 0 ? '+' : '') + n2(pnl) + ', ' + n2((pnl / w.capital0) * 100) + ' %). ' +
      w.positions.length + ' posiciones abiertas, ' + w.library.length + ' estrategias en cartera, ' + w.closed.length + ' operaciones cerradas. Estado: ' + w.status + '. Régimen BTC: ' + w.regime + '.'
  }
  if (/posicion|abierta|operacion/.test(t)) {
    if (!w.positions.length) return 'Ahora mismo no tengo ninguna posición abierta. Las estrategias esperan su próxima señal.'
    return w.positions.map(p => {
      const px = w.prices[p.asset] || p.entry
      const u = p.side * (px - p.entry) * p.qty
      return (p.side === 1 ? 'Largo ' : 'Corto ') + p.asset + ' desde ' + n2(p.entry) + ', stop ' + n2(p.stop) + ', resultado ' + (u >= 0 ? '+' : '') + n2(u) + ' EUR.'
    }).join(' ')
  }
  if (/senal|proxima|cuando/.test(t)) {
    if (!w.library.length) return 'Todavía no hay estrategias aprobadas. El laboratorio sigue probando candidatas.'
    const tfs = Array.from(new Set(w.library.map(l => l.tf)))
    return 'Las señales solo cambian al cerrar una vela. Próximo cierre: ' + tfs.map(tf => tf + ' en ' + minsToClose(tf) + ' min').join(', ') + '. Hay ' + w.library.length + ' estrategias vigilando.'
  }
  if (/aprend|leccion|descubr/.test(t)) {
    const s = w.stats
    const rate = s.tested ? ((s.passed / s.tested) * 100).toFixed(2) : '0'
    const top = Object.entries(s.reasons).sort((a, b) => b[1] - a[1])[0]
    return 'He probado ' + s.tested + ' ideas y solo el ' + rate + ' % supera las pruebas. El motivo de descarte más común: ' + (top ? top[0] + ' (' + top[1] + ' veces)' : 'aún sin datos') + '. Lo normal es que casi nada funcione.'
  }
  if (/valid|robust|fiable|funciona/.test(t)) {
    const best = [...w.library].sort((a, b) => b.ev.score - a.ev.score)[0]
    if (!best) return 'Aún no hay ninguna estrategia validada.'
    return 'Cada estrategia se prueba en tres tramos (entrenar, validar y uno ciego) y debe ganar también en otros activos. La mejor, ' + best.name + ' en ' + best.asset + ', hizo ' + n2(best.ev.seg[2].ret) + ' % en el tramo ciego. Ojo: con miles de pruebas alguna pasa por azar, así que esto no garantiza nada.'
  }
  if (/regla|riesgo|limite|stop/.test(t)) {
    const l = w.limits
    return 'Reglas: ' + (l.riskPct * 100).toFixed(0) + ' % de riesgo por operación, nunca sin stop loss, pérdida diaria máx. ' + (l.dailyLoss * 100).toFixed(0) + ' %, caída del ' + (l.killDD * 100).toFixed(0) + ' % apaga todo y máx. ' + (l.maxAsset * 100).toFixed(0) + ' % en un solo activo.'
  }
  if (/mejor/.test(t)) {
    const best = [...w.library].sort((a, b) => b.ev.score - a.ev.score)[0]
    return best ? 'La mejor ahora: ' + best.name + ' en ' + best.asset + ' ' + best.tf + ' (puntuación ' + best.ev.score.toFixed(2) + ').' : 'Aún no hay ninguna aprobada.'
  }
  if (/miedo|codicia|fng|sentimiento/.test(t)) {
    const m = w.macro
    return m.fng === null ? 'Aún no tengo el índice de miedo y codicia.' : 'Miedo y codicia: ' + m.fng + ' (' + m.fngLabel + '). Dominancia de BTC ' + (m.dom === null ? '—' : n2(m.dom) + ' %') + '. Mercado: ' + m.label + '.'
  }
  if (/funding|financiacion/.test(t)) {
    const f = Object.entries(w.macro.funding).filter(e => e[1] !== null) as [string, number][]
    return f.length ? 'Funding BTC perpetuo: ' + f.map(([k, v]) => k + ' ' + (v * 100).toFixed(4) + ' %').join(' · ') + '.' : 'Ahora no tengo datos de funding.'
  }
  if (/arbitraje|spread|diferencia/.test(t)) {
    const rows = Object.entries(w.macro.spreads).map(([s, v]) => s.replace('EUR', '') + ': Kraken ' + (v.kraken === null ? '—' : v.kraken.toFixed(1)) + ' pb, Coinbase ' + (v.coinbase === null ? '—' : v.coinbase.toFixed(1)) + ' pb')
    return rows.length ? 'Diferencia frente a OKX: ' + rows.join(' · ') + '. Con costes de unos 10 pb ida y vuelta casi nunca compensa.' : 'Aún no tengo datos de otros exchanges.'
  }
  if (/dvol|opcion/.test(t)) return w.macro.dvol === null ? 'Sin datos de opciones ahora.' : 'DVOL de BTC (volatilidad implícita de opciones en Deribit): ' + w.macro.dvol.toFixed(1) + '.'
  if (/plantilla|agentes|departamento|personal/.test(t)) {
    const tot = Object.values(w.headcount).reduce((s, v) => s + v, 0)
    return 'Hay ' + tot + ' agentes activos. La plantilla crece según la carga real: ' + w.stats.tested + ' ideas probadas, ' + w.library.length + ' estrategias, ' + w.tradesTotal + ' operaciones cerradas.'
  }
  if (/mercado|regimen|tendencia/.test(t)) return 'Régimen de mercado según BTC en 4h: ' + w.regime + '.'
  return 'Puedo contarte cómo voy, mis posiciones, la próxima señal, qué he aprendido, si una estrategia está validada o qué reglas sigo. Prueba con una de las preguntas de arriba.'
}

/** Quita restos de markdown y citas que a veces devuelve Gemini ("**", "[cite: ...]"). */
export const plain = (s: string) => s.replace(/\*\*/g, '').replace(/^\s*[*-]\s+/gm, '• ').replace(/\s*\[cite[^\]]*\]/g, '').replace(/\n{3,}/g, '\n\n').trim()
