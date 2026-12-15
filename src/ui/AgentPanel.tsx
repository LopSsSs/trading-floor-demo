import { useEffect, useRef, useState } from 'react'
import { PROMO_N } from '../lib/types'
import type { ClosedTrade } from '../lib/types'
import { world } from '../lib/world'
import type { Agent } from '../lib/world'
import { ZONES, logDept } from '../lib/layout'
import { askAgent, fetchAgentTrades, fetchLabSeat } from '../lib/sync'
import { labAgentId } from '../lib/types'
import { context, plain } from '../lib/chat'
import { deptLabel, dutyOf, eur, factsOf, farmOf, paramsText, pct, personaOf, resultsOf, seatLogs, strategyOf } from '../lib/agents'

type Msg = { who: 'tu' | 'ia'; text: string; err?: boolean }
// Las conversaciones se guardan mientras la pagina esta abierta, para poder cerrar la ficha y volver.
const chats = new Map<number, Msg[]>()
// Preguntas en vuelo por agente: si cierras la ficha y la reabres mientras Gemini piensa, sigue apareciendo "pensando".
const pending = new Set<number>()

const n2 = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 2, minimumFractionDigits: 2 })
const when = (ms: number) => new Date(ms).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

const QUICK_STRAT = ['¿Cómo te va?', '¿Cómo funciona tu estrategia?', '¿Por qué hiciste tu última operación?', '¿Qué riesgos ves ahora?', '¿Qué opinas de tu resultado?']
const QUICK_SUPPORT = ['¿En qué trabajas?', '¿Qué has hecho últimamente?', '¿Cómo ves el mercado hoy?']

function Trades({ list, open, total, fail }: { list: { id: number; t: ClosedTrade }[]; open: string; total: number; fail: boolean }) {
  return (
    <>
      <h4 className="sub">Operaciones ({total} cerradas)</h4>
      <div className="trades">
        {open && <p className="trow openrow"><b>ABIERTA</b> {open}</p>}
        {list.length === 0 && !open && <p className="muted">{fail ? 'No se pudieron cargar las operaciones. Reintento solo…' : total ? 'Cargando las operaciones…' : 'Todavía no ha cerrado ninguna operación.'}</p>}
        {list.map(({ id, t }) => {
          const move = (t.exit / t.entry - 1) * t.side * 100
          return (
            <p key={id} className="trow">
              <span className="tw">{when(t.at)}</span>
              <i className={'pill ' + (t.side === 1 ? 'long' : 'short')}>{t.side === 1 ? 'LARGO' : 'CORTO'}</i>
              <span>{t.asset.replace('EUR', '')} {n2(t.entry)} → {n2(t.exit)}</span>
              <b className={t.pnl >= 0 ? 'up' : 'down'}>{eur(t.pnl)} <small>({move >= 0 ? '+' : ''}{n2(move)} %)</small></b>
              <small className="muted">{t.reason}{t.pool === 'lab' ? ' · I+D' : ''}</small>
              {t.ex && <small className="muted">En OKX: <b className={t.ex.pnl >= 0 ? 'up' : 'down'}>{eur(t.ex.pnl)}</b> · entrada {n2(t.ex.entry)} € → salida {n2(t.ex.exit)} € · comisiones {n2(t.ex.cost)} €{t.ex.approx ? ' · precio aproximado' : ''}</small>}
            </p>
          )
        })}
      </div>
      {list.length > 0 && list.length < total && <p className="muted">Se muestran las {list.length} más recientes de {total}: el servidor guarda las últimas 1.500 operaciones de todos los agentes juntos.</p>}
    </>
  )
}

/** Ficha de un agente: estrategia, resultados reales, todas sus operaciones y chat directo con Gemini. */
export function AgentPanel({ agent, onClose }: { agent: Agent; onClose: () => void }) {
  const own = strategyOf(world, agent)
  const zone = ZONES.find(z => z.id === agent.zone)
  const sid = own ? own.s.id : ''
  const [trades, setTrades] = useState<{ id: number; t: ClosedTrade }[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(pending.has(agent.id))
  const [fail, setFail] = useState(false)
  const [, force] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const msgs = chats.get(agent.id) || []

  useEffect(() => {
    setFail(false)
    stick.current = true // otro agente: su chat empieza mostrando el final
    if (!sid) return
    let live = true
    // Tras un ascenso, el mismo id de estrategia tiene operaciones de I+D (otra cuenta): solo se muestran las de su cuenta actual.
    const lab = own ? own.where === 'id' : false
    const go = () => { fetchAgentTrades(sid).then(t => { if (live) { setTrades(t.filter(x => (x.t.pool === 'lab') === lab)); setFail(false) } }).catch(() => { if (live) setFail(true) }) }
    go()
    const iv = setInterval(go, 20000)
    return () => { live = false; clearInterval(iv) }
  }, [sid]) // eslint-disable-line react-hooks/exhaustive-deps
  // Incubadora I+D 2: el estado solo trae las 60 mejores estrategias; la de este puesto se pide al motor y se refresca cada 20 s.
  useEffect(() => {
    if (agent.dept !== 'id2') return
    let live = true
    const go = () => { fetchLabSeat(labAgentId('id2', agent.idx)).then(() => { if (live) force(v => v + 1) }).catch(() => undefined) }
    go()
    const iv = setInterval(go, 20000)
    return () => { live = false; clearInterval(iv) }
  }, [agent.dept, agent.idx])
  // Solo baja al final si el lector ya estaba abajo (o acaba de preguntar): si sube a leer, no se lo quita.
  const stick = useRef(true)
  useEffect(() => { if (stick.current) box.current?.scrollTo(0, box.current.scrollHeight) }, [msgs.length, busy])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])

  const send = async (q: string) => {
    if (!q.trim() || pending.has(agent.id)) return
    const cur = chats.get(agent.id) || []
    // Los errores no se mandan a Gemini como si fueran parte de la conversacion.
    const history = cur.filter(m => !m.err).slice(-12).map(m => ({ who: m.who, text: m.text }))
    stick.current = true // al preguntar, se ve la pregunta y la respuesta que llega
    chats.set(agent.id, [...cur, { who: 'tu', text: q }])
    pending.add(agent.id)
    setText('')
    setBusy(true)
    let reply: Msg
    try {
      const facts = factsOf(world, agent, own, trades)
      const r = await askAgent(q, personaOf(agent, own), facts + '\n\nOFICINA (resumen):\n' + context(world).slice(0, 9000), history)
      reply = 'text' in r ? { who: 'ia', text: plain(r.text) } : { who: 'ia', text: 'No he podido responder ahora mismo: ' + r.error, err: true }
    } catch (e) {
      reply = { who: 'ia', text: 'No he podido responder ahora mismo: ' + String(e), err: true }
    }
    chats.set(agent.id, [...(chats.get(agent.id) || []), reply])
    pending.delete(agent.id)
    setBusy(false)
    force(v => v + 1)
  }

  const fm = farmOf(world, agent)
  const r = own ? resultsOf(world, own) : null
  const p = own && own.pos
  const openTxt = p && r ? (p.side === 1 ? 'largo ' : 'corto ') + p.asset.replace('EUR', '') + ' desde ' + n2(p.entry) + ' · stop ' + n2(p.stop) + ' · ' + eur(r.open) : ''
  const mine = !own ? seatLogs(world, agent).slice(0, 5) : []
  const tasks = !own ? world.log.filter(l => l.dept === logDept(agent.dept) && !mine.includes(l)).slice(0, 4) : []
  const first = agent.name.split(' ')[0]

  return (
    <div className="agentpanel" role="dialog" aria-label={'Ficha de ' + agent.name}>
      <button type="button" className="x" onClick={onClose} aria-label="Cerrar">×</button>
      <h2>{agent.name}</h2>
      <p className="sub2"><b style={{ color: zone ? zone.color : '#b6ff3b' }}>{deptLabel(agent.dept)}</b> · {agent.role}</p>

      {own && r ? (
        <>
          <p className="stratline">
            <i className={'pill ' + (own.where === 'sala' ? 'sala' : own.s.ready ? 'ready' : 'lab')}>{own.where === 'sala' ? 'sala de trading' : own.s.ready ? 'lista para subir' : 'I+D'}</i>
            {p ? <i className={'pill ' + (p.side === 1 ? 'long' : 'short')}>{p.side === 1 ? 'LARGO' : 'CORTO'}</i> : <i className="pill">esperando señal</i>}
          </p>
          <h4 className="sub">Estrategia</h4>
          <p className="stratname">{own.s.name} <small>· {own.s.asset.replace('EUR', '')} {own.s.tf} · stop {own.s.stopAtr} ATR</small></p>
          <p className="muted">Qué hace: {paramsText(own.s)}.</p>
          <div className="kv">
            <span>Rentabilidad</span><b className={r.ret >= 0 ? 'up' : 'down'}>{r.ret >= 0 ? '+' : ''}{pct(r.ret, 2)} <small>({eur(r.total)})</small></b>
            <span>Win rate (acierto)</span><b>{r.n ? pct(r.win) : '—'} <small>({r.wins} de {r.n})</small></b>
            <span>Operaciones cerradas</span><b>{r.n} <small>({r.wins} ganadas · {r.losses} perdidas)</small></b>
            <span>Factor de beneficio</span><b>{r.n ? n2(r.pf) : '—'}</b>
            <span>Resultado cerrado</span><b className={r.pnl >= 0 ? 'up' : 'down'}>{eur(r.pnl)}</b>
            <span>Hoy</span><b className={r.today >= 0 ? 'up' : 'down'}>{eur(r.today)}</b>
            <span>Prueba ciega (backtest)</span><b>{own.s.ev.seg[2].ret >= 0 ? '+' : ''}{n2(own.s.ev.seg[2].ret)} %</b>
          </div>
          {own.where === 'id' && (
            <div className="prog" title="Para subir a la sala: 40 operaciones, ganando y con factor de beneficio de 1,3 o más">
              <span>Camino a la sala: {Math.min(r.n, PROMO_N)}/{PROMO_N} operaciones</span>
              <i><u style={{ width: Math.min(100, (r.n / PROMO_N) * 100) + '%' }} /></i>
            </div>
          )}
          {r.n < PROMO_N && <p className="muted">Muestra pequeña: con tan pocas operaciones el porcentaje aún no demuestra nada.</p>}
          <Trades list={trades} open={openTxt} total={r.n} fail={fail} />
        </>
      ) : (
        <>
          <p className="stratline"><i className="pill">{dutyOf(agent)}</i></p>
          {fm && (
            <div className="kv">
              <span>Su rincón de búsqueda</span><b>{fm.family} · {fm.asset.replace('EUR', '')} · {fm.tf} <small>(probador nº {fm.copy + 1})</small></b>
              <span>Pruebas hechas</span><b>{fm.tested.toLocaleString('es-ES')}</b>
              <span>Estrategias aprobadas</span><b>{fm.passed.toLocaleString('es-ES')} <small>{fm.tested ? '(' + pct((fm.passed / fm.tested) * 100, 1) + ')' : ''}</small></b>
            </div>
          )}
          {agent.dept === 'id2' && <p className="muted">Puesto libre de la incubadora: espera una candidata que supere las pruebas de la Granja.</p>}
          <p className="muted">Este puesto no lleva una estrategia de trading propia: su trabajo es el que indica la etiqueta, con datos reales del motor. Las operaciones las hacen los agentes de la sala de trading y de I+D (ábrelos desde el ranking).</p>
          {mine.length > 0 && (
            <>
              <h4 className="sub">Sus últimos informes</h4>
              <div className="trades">{mine.map((l, i) => <p key={l.t + '-m' + i} className="trow plain"><span>{l.text}</span></p>)}</div>
            </>
          )}
          {mine.length === 0 && <p className="muted">Aún no ha publicado ningún informe desde que abriste esta pantalla: los puestos informan por turnos.</p>}
          {tasks.length > 0 && (
            <>
              <h4 className="sub">Otras tareas de su departamento</h4>
              <div className="trades">{tasks.map((l, i) => <p key={l.t + '-' + i} className="trow plain"><span>{l.text}</span></p>)}</div>
            </>
          )}
        </>
      )}

      <h4 className="sub">Habla con {first} <span className="tag">IA · Gemini</span></h4>
      <div className="msgs" ref={box} role="log" aria-live="polite" onScroll={() => { const b = box.current; if (b) stick.current = b.scrollHeight - b.scrollTop - b.clientHeight < 60 }}>
        {msgs.length === 0 && <p className="muted">Pregúntale lo que quieras: contesta con sus propios datos reales.</p>}
        {msgs.slice(-30).map((m, i) => <p key={msgs.length - Math.min(30, msgs.length) + i} className={'msg ' + m.who}>{m.text}</p>)}
        {busy && <p className="msg ia muted">{first} está pensando…</p>}
      </div>
      <div className="chips">{(own ? QUICK_STRAT : QUICK_SUPPORT).map(q => <button key={q} disabled={busy} onClick={() => send(q)}>{q}</button>)}</div>
      <form onSubmit={e => { e.preventDefault(); send(text) }}>
        <input value={text} onChange={e => setText(e.target.value)} placeholder={'Escribe a ' + first + '...'} aria-label={'Pregunta para ' + first} readOnly={busy} />
      </form>
    </div>
  )
}
