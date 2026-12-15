import { useState } from 'react'
import { LAB_SIZE, PROMO_N, PROMO_PF, PROMO_T, SQUAD_IDS, SQUAD_LABEL, labDept, labSeat, recPf } from '../lib/types'
import type { Position, Rec, SquadId } from '../lib/types'
import { world } from '../lib/world'

const eur = (n: number) => (n >= 0 ? '+' : '') + n.toLocaleString('es-ES', { maximumFractionDigits: 2, minimumFractionDigits: 2 }) + ' €'
const today = () => new Date().toISOString().slice(0, 10)

type Where = 'sala' | 'id' | SquadId
/** Lo que el ranking necesita de una estrategia (la de la sala, la de I+D o la de un departamento de 15 min). */
interface Strat { id: string; name: string; asset: string; tf: string; ready?: boolean; rec?: Rec }
interface Row { aid: number | null; name: string; where: Where; s: Strat; total: number; hoy: number; n: number; win: number; pf: number; curve: number[]; side: number }

function unrealized(p: Position | undefined): number {
  if (!p) return 0
  const px = world.prices[p.asset] || p.entry
  return p.side * (px - p.entry) * p.qty
}

function rows(): Row[] {
  const out: Row[] = []
  const add = (s: Strat, where: Where, agentId: number, pos: Position[]) => {
    const p = pos.find(x => x.stratId === s.id)
    const r = s.rec
    const open = unrealized(p)
    const realized = r ? r.pnl : 0
    const ag = where === 'sala' ? world.agentOf('trading', agentId) : where === 'id' ? world.agentOf(labDept(agentId), labSeat(agentId)) : world.agentOf(where, agentId)
    out.push({
      aid: ag ? ag.id : null,
      name: ag ? ag.name : 'Agente ' + agentId,
      where, s, total: realized + open, hoy: (r && r.day === today() ? r.dayPnl : 0) + open,
      n: r ? r.n : 0, win: r && r.n ? (r.w / r.n) * 100 : 0, pf: r ? recPf(r) : 0,
      curve: [0, ...(r ? r.curve : []), realized + open], side: p ? p.side : 0,
    })
  }
  for (const s of world.library) add(s, 'sala', s.agentId, world.positions)
  for (const s of world.lab.strats) add(s, 'id', s.agentId, world.lab.pos)
  // Los dos departamentos de 15 min operan con la cuenta de la Sala: sus posiciones estan en la misma lista.
  for (const sq of SQUAD_IDS) for (const s of world.squads[sq]?.strats || []) add({ id: s.id, name: s.name, asset: s.asset, tf: '15m', rec: s.rec }, sq, s.agentId, world.positions)
  // Por resultado; a igualdad (p. ej. todos a 0 al principio), primero los que tienen posicion abierta.
  return out.sort((a, b) => b.total - a.total || Math.abs(b.side) - Math.abs(a.side))
}

function Spark({ v }: { v: number[] }) {
  const lo = Math.min(...v)
  const hi = Math.max(...v)
  const span = hi - lo || 1
  const pts = v.map((x, i) => (i / Math.max(1, v.length - 1)) * 70 + ',' + (18 - ((x - lo) / span) * 16)).join(' ')
  return <svg width="72" height="20" viewBox="0 0 72 20"><polyline points={pts} fill="none" stroke={v[v.length - 1] >= 0 ? '#b6ff3b' : '#ff5a4d'} strokeWidth="1.5" /></svg>
}

type Filter = 'todos' | Where
const label = (k: Filter) => (k === 'todos' ? 'Todos' : k === 'sala' ? 'Sala de trading' : k === 'id' ? 'I+D' : SQUAD_LABEL[k])

/** Ranking de agentes con estrategia: sala de trading, I+D y los departamentos de velas de 15 min, por resultado real (cerrado + abierto). */
export function Ranking({ onOpen }: { onOpen: (id: number) => void }) {
  const [only, setOnly] = useState<Filter>('todos')
  const all = rows()
  const list = all.filter(r => only === 'todos' || r.where === only)
  const tot = all.reduce((s, r) => s + r.total, 0)
  const lab = world.lab
  const filters: Filter[] = ['todos', 'sala', 'id', ...SQUAD_IDS]
  return (
    <section className="card">
      <h3>RANKING DE AGENTES <span className="tag">resultado real · dinero ficticio</span></h3>
      <div className="chips">
        {filters.map(k => <button key={k} className={only === k ? 'on' : ''} onClick={() => setOnly(k)}>{label(k)}</button>)}
      </div>
      <p className="muted"><b>{all.filter(r => r.side !== 0).length} operando ahora</b> y {all.filter(r => r.side === 0).length} esperando señal (solo entran al cerrar una vela de 15 min con señal nueva o reciente) · {eur(tot)} entre todos · I+D: {lab.n ?? lab.strats.length}/{LAB_SIZE} puestos ocupados (aquí se ven los 60 mejores), {lab.promoted} ascensos, {lab.dropped} bajas. Para subir de I+D: {PROMO_N} operaciones, ganando, con factor ≥ {String(PROMO_PF).replace('.', ',')} y estadístico t ≥ {PROMO_T} (con cientos de candidatos, algunos ganan solo por suerte). Relámpago y Centella operan con la cuenta de la Sala.</p>
      <div className="rank">
        {list.length === 0 && <p className="muted">Aún no hay agentes con estrategia.</p>}
        {list.map((r, i) => (
          <div key={r.where + r.s.id} className={'rrow' + (r.aid !== null ? ' click' : '')} onClick={() => { if (r.aid !== null) onOpen(r.aid) }} onKeyDown={e => { if (r.aid !== null && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onOpen(r.aid) } }} role={r.aid !== null ? 'button' : undefined} tabIndex={r.aid !== null ? 0 : undefined} title="Ver la ficha de este agente">
            <span className="pos">{i + 1}</span>
            <div className="who">
              <b>{r.name}</b>
              <small>
                <i className={'pill ' + (r.where === 'sala' ? 'sala' : r.where === 'id' && r.s.ready ? 'ready' : 'lab')}>{r.where === 'sala' ? 'sala' : r.where === 'id' ? (r.s.ready ? 'lista para subir' : 'I+D') : SQUAD_LABEL[r.where]}</i>
                {r.side !== 0 ? <i className={'pill ' + (r.side === 1 ? 'long' : 'short')}>{r.side === 1 ? 'LARGO' : 'CORTO'}</i> : <i className="pill">esperando señal</i>}
                {r.s.name} · {r.s.asset.replace('EUR', '')} {r.s.tf}
              </small>
              <small className="muted">{r.n} operaciones{r.n ? ' · ' + r.win.toFixed(0) + ' % ganadoras · factor ' + r.pf.toFixed(2).replace('.', ',') : ''}{r.n < PROMO_N ? ' · muestra pequeña' : ''}</small>
            </div>
            <Spark v={r.curve} />
            <div className="pnl">
              <b className={r.total >= 0 ? 'up' : 'down'}>{eur(r.total)}</b>
              <small>hoy {eur(r.hoy)}</small>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
