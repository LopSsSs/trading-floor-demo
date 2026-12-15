import { useEffect, useRef, useState } from 'react'
import { ask, context, plain, QUICK } from '../lib/chat'
import { askAI } from '../lib/sync'
import { ZONES } from '../lib/layout'
import { world } from '../lib/world'
import { MAX_LIBRARY } from '../lib/types'

const n2 = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 2, minimumFractionDigits: 2 })
// Un departamento puede ocupar varias salas (Granja, Incubadora 2): se busca por departamento y se quita la letra de la sala.
const deptName = (id: string) => ((ZONES.find(z => (z.dept ?? z.id) === id) || { label: id }).label).split(' · ')[0]
const deptColor = (id: string) => (ZONES.find(z => (z.dept ?? z.id) === id) || { color: '#b6ff3b' }).color

export function Chat() {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [, force] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  // Solo se baja al final cuando llega un mensaje y el lector ya estaba abajo: antes bajaba en cada repintado y no dejaba subir a leer.
  const stick = useRef(true)
  const onScroll = () => { const b = box.current; if (b) stick.current = b.scrollHeight - b.scrollTop - b.clientHeight < 60 }
  useEffect(() => { if (stick.current) box.current?.scrollTo(0, box.current.scrollHeight) }, [world.chat.length, busy])
  const send = async (q: string) => {
    if (!q.trim() || busy) return
    const history = world.chat.slice(-12)
    stick.current = true // al preguntar, se ve la pregunta y la respuesta que llega
    world.chat.push({ who: 'tu', text: q })
    setText('')
    setBusy(true)
    const r = await askAI(q, context(world), history)
    // Si la IA falla, se responde con los datos locales para no dejar la pregunta sin contestar.
    world.chat.push({ who: 'ia', text: 'text' in r ? plain(r.text) : ask(world, q) + ' (IA no disponible: ' + r.error + ')' })
    setBusy(false)
    force(v => v + 1)
  }
  return (
    <section className="card">
      <h3>CONVERSACIÓN <span className="tag">IA · pregunta lo que quieras</span></h3>
      <div className="msgs" ref={box} onScroll={onScroll}>
        {world.chat.length === 0 && <p className="muted">Pregúntale lo que quieras, de la oficina o de cualquier tema: conoce los datos reales de la simulación y puede buscar en internet.</p>}
        {world.chat.slice(-30).map((m, i) => <p key={i} className={'msg ' + m.who}>{m.text}</p>)}
        {busy && <p className="msg ia muted">Iris está pensando…</p>}
      </div>
      <div className="chips">{QUICK.map(q => <button key={q} disabled={busy} onClick={() => send(q)}>{q}</button>)}</div>
      <form onSubmit={e => { e.preventDefault(); send(text) }}>
        <input value={text} onChange={e => setText(e.target.value)} placeholder="Escribe a Iris..." disabled={busy} />
      </form>
    </section>
  )
}

const int = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 0 })
const pc = (n: number, d = 1) => n.toLocaleString('es-ES', { maximumFractionDigits: d, minimumFractionDigits: d }) + ' %'

/** Cifras reales acumuladas por el servidor (no niveles inventados). */
export function Training() {
  const s = world.stats
  const p = world.perf
  const closed = p.wins + p.losses
  const active = world.library.length
  const dd = world.peak ? Math.max(0, 1 - world.equity() / world.peak) : 0
  const fam = Object.entries(s.byFamily).filter(e => e[1][0] >= 30).sort((x, y) => y[1][1] / y[1][0] - x[1][1] / x[1][0])
  const tf = Object.entries(s.byTf).filter(e => e[1][0] >= 30).sort((x, y) => y[1][1] / y[1][0] - x[1][1] / x[1][0])
  const why = Object.entries(s.reasons).sort((x, y) => y[1] - x[1])[0]
  return (
    <section className="card">
      <h3>RENDIMIENTO <span className="tag">datos reales del servidor</span></h3>
      <h4 className="sub">Análisis técnico</h4>
      <div className="kv">
        <span>Ideas probadas</span><b>{int(s.tested)}</b>
        <span>Pasan todos los filtros</span><b>{int(s.passed)} ({s.tested ? pc((s.passed / s.tested) * 100, 2) : '—'})</b>
      </div>
      <h4 className="sub">Gestión de riesgo</h4>
      <div className="kv">
        <span>Operaciones cerradas</span><b>{int(closed)}</b>
        <span>Ganadoras</span><b>{closed ? int(p.wins) + ' (' + pc((p.wins / closed) * 100) + ')' : '—'}</b>
        <span>Factor de beneficio</span><b>{p.grossLoss ? (p.grossWin / p.grossLoss).toFixed(2).replace('.', ',') : closed ? '∞' : '—'}</b>
        <span>Caída máxima</span><b>{pc(Math.max(p.maxDD, dd) * 100, 2)}</b>
        <span>Caída ahora</span><b>{pc(dd * 100, 2)}</b>
      </div>
      <h4 className="sub">Comité</h4>
      <div className="kv">
        <span>Estrategias activas</span><b>{active} de {MAX_LIBRARY}</b>
        <span>Aprobadas en total</span><b>{int(s.approved)}</b>
        <span>Retiradas por otras mejores</span><b>{int(Math.max(0, s.approved - active))}</b>
      </div>
      <ul className="lessons">
        {fam[0] && <li>«{fam[0][0]}» supera más pruebas ({((fam[0][1][1] / fam[0][1][0]) * 100).toFixed(1)} %)</li>}
        {tf[0] && <li>Marco de {tf[0][0]}: {((tf[0][1][1] / tf[0][1][0]) * 100).toFixed(1)} % de acierto</li>}
        {why && <li>Descarte habitual: {why[0]}</li>}
        <li>Sin tramo ciego no hay aprobación</li>
        <li>Sin stop loss no hay operación</li>
      </ul>
    </section>
  )
}

export function Portfolio() {
  return (
    <section className="card">
      <h3>CARTERA <span className="tag">{world.library.length} estrategias</span></h3>
      <div className="rows">
        {world.library.length === 0 && <p className="muted">El laboratorio aún busca. La primera aprobada aparece aquí.</p>}
        {world.library.slice(0, 10).map(l => {
          const p = world.positions.find(x => x.stratId === l.id)
          return (
            <div key={l.id} className="row">
              <span>{l.name}<small> {l.asset.replace('EUR', '')} {l.tf}</small></span>
              <b className={p ? (p.side === 1 ? 'up' : 'down') : 'muted'}>{p ? (p.side === 1 ? 'LARGO' : 'CORTO') : 'espera'}</b>
              <em>+{n2(l.ev.seg[2].ret)} %</em>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function Feed() {
  return (
    <section className="card feed">
      <h3>ACTIVIDAD</h3>
      {world.log.slice(0, 14).map((l, i) => (
        <p key={l.t + '-' + i}><b style={{ color: deptColor(l.dept) }}>{deptName(l.dept)}</b> {l.text}</p>
      ))}
    </section>
  )
}
