import { world } from '../lib/world'
import { ASSETS, MAJORS } from '../lib/types'

const n2 = (n: number, d = 2) => n.toLocaleString('es-ES', { maximumFractionDigits: d, minimumFractionDigits: d })
const sg = (n: number, d = 2) => (n >= 0 ? '+' : '') + n2(n, d)

export function EquityChart() {
  const eq = world.equity()
  const all = world.equityHist.concat([{ t: Date.now(), v: eq }])
  if (all.length < 3) return <section className="card"><h3>CAPITAL EN DIRECTO</h3><p className="muted">Recopilando datos del servidor...</p></section>
  // En % sobre el capital inicial; el eje se ajusta al rango real e incluye siempre la línea del 0 %
  const c0 = world.capital0 || all[0].v || 1
  const pc = all.map(p => (p.v / c0 - 1) * 100)
  const lo = Math.min(0, ...pc)
  const hi = Math.max(0, ...pc)
  const span = hi - lo || 1
  const W = 330
  const H = 84
  const t0 = all[0].t
  const tSpan = all[all.length - 1].t - t0 || 1
  const y = (v: number) => H - 6 - ((v - lo) / span) * (H - 14)
  const line = all.map((p, i) => ((p.t - t0) / tSpan * W).toFixed(1) + ',' + y(pc[i]).toFixed(1)).join(' ')
  const up = eq >= c0
  const days = tSpan / 86400000
  const period = days >= 1 ? n2(days, 1) + ' días' : Math.round(tSpan / 60000) + ' min'
  return (
    <section className="card">
      <h3>CAPITAL EN DIRECTO <span className="tag">últimos {period}</span></h3>
      <svg viewBox={'0 0 ' + W + ' ' + H} className="chart">
        <line x1="0" x2={W} y1={y(0)} y2={y(0)} stroke="rgba(255,255,255,0.25)" strokeDasharray="3 3" strokeWidth="1" />
        <polygon points={'0,' + H + ' ' + line + ' ' + W + ',' + H} fill={up ? 'rgba(182,255,59,0.12)' : 'rgba(255,90,77,0.12)'} />
        <polyline points={line} fill="none" stroke={up ? '#b6ff3b' : '#ff5a4d'} strokeWidth="1.6" />
      </svg>
      <div className="axis"><span>{sg(lo)} %</span><b className={up ? 'up' : 'down'}>{n2(eq, 0)} € ({sg(pc[pc.length - 1])} %)</b><span>{sg(hi)} %</span></div>
    </section>
  )
}

export function Market() {
  const m = world.macro
  const fund = Object.entries(m.funding).filter(e => e[1] !== null) as [string, number][]
  return (
    <section className="card">
      <h3>MERCADO EN VIVO <span className={'tag ' + (m.label === 'RISK-ON' ? 'up' : m.label === 'RISK-OFF' ? 'down' : '')}>{m.label}</span></h3>
      <div className="kv">
        <span>Miedo y codicia</span><b>{m.fng === null ? '—' : m.fng + ' · ' + m.fngLabel}</b>
        <span>Dominancia BTC</span><b>{m.dom === null ? '—' : n2(m.dom, 1) + ' %'}</b>
        <span>Capitalización 24 h</span><b className={(m.mcapChg || 0) >= 0 ? 'up' : 'down'}>{m.mcapChg === null ? '—' : sg(m.mcapChg) + ' %'}</b>
        <span>DVOL BTC (opciones)</span><b>{m.dvol === null ? '—' : n2(m.dvol, 1)}</b>
        <span>Funding BTC</span><b>{fund.length ? fund.map(([k, v]) => k + ' ' + sg(v * 100, 4)).join(' · ') : '—'}</b>
      </div>
      <table className="tbl">
        <thead><tr><th>Activo</th><th>Precio</th><th>24 h</th><th>Kraken</th><th>Coinb.</th></tr></thead>
        <tbody>
          {ASSETS.map(a => {
            const s = m.spreads[a]
            const ch = world.change24[a]
            return (
              <tr key={a}>
                <td>{a.replace('EUR', '')}</td>
                <td>{world.prices[a] ? n2(world.prices[a], world.prices[a] >= 100 ? 0 : 3) : '—'}</td>
                <td className={ch === undefined ? '' : ch >= 0 ? 'up' : 'down'}>{ch === undefined ? '—' : sg(ch) + '%'}</td>
                <td>{s && s.kraken !== null ? sg(s.kraken, 1) : '—'}</td>
                <td>{s && s.coinbase !== null ? sg(s.coinbase, 1) : '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="muted">Kraken y Coinbase: diferencia en puntos básicos frente a OKX.</p>
    </section>
  )
}

function Meter({ label, value, limit, danger }: { label: string; value: number; limit: number; danger?: boolean }) {
  const f = Math.max(0, Math.min(1, value / limit))
  return (
    <div className="meter">
      <span>{label}</span><b>{n2(value, 1)} / {n2(limit, 0)} %</b>
      <i><u style={{ width: Math.round(f * 100) + '%', background: danger || f > 0.8 ? '#ff5a4d' : '#b6ff3b' }} /></i>
    </div>
  )
}

export function RiskPanel() {
  const eq = world.equity() || 1
  const l = world.limits
  const loss = Math.max(0, -((eq / world.dayStart - 1) * 100))
  const dd = Math.max(0, (1 - eq / world.peak) * 100)
  return (
    <section className="card">
      <h3>RIESGOS <span className="tag">límites reales aplicados</span></h3>
      <Meter label="Pérdida de hoy" value={loss} limit={l.dailyLoss * 100} />
      <Meter label="Caída desde máximo" value={dd} limit={l.killDD * 100} />
      {ASSETS.map(a => {
        let n = 0
        for (const p of world.positions) if (p.asset === a) n += p.qty * (world.prices[a] || p.entry)
        // Las 5 principales siempre; el resto de las 20 solo si hay dinero invertido en ellas.
        if (!n && !MAJORS.includes(a)) return null
        return <Meter key={a} label={'Exposición ' + a.replace('EUR', '')} value={(n / eq) * 100} limit={l.maxAsset * 100} />
      })}
      {world.dailyBlocked && <p className="down">Límite diario alcanzado: sin operaciones nuevas hoy.</p>}
    </section>
  )
}

import { ZONES } from '../lib/layout'

export function Staffing() {
  const total = ZONES.reduce((s, z) => s + world.hcZone(z), 0)
  const cap = ZONES.reduce((s, z) => s + z.agents, 0)
  return (
    <section className="card">
      <h3>PLANTILLA <span className="tag">{total} de {cap} puestos · todos con trabajo real</span></h3>
      <div className="staff">
        {/* Un departamento con varias salas (Granja, Incubadora 2) cuenta como una sola fila. */}
        {ZONES.filter(z => z.agents > 0 && (z.seatBase || 0) === 0).map(z => {
          const dept = z.dept ?? z.id
          const cap = ZONES.filter(x => (x.dept ?? x.id) === dept).reduce((s, x) => s + x.agents, 0)
          const name = z.label.split(' · ')[0]
          return (
            <div key={z.id} className="srow">
              <span style={{ color: z.color }}>{name.length > 22 ? name.slice(0, 21) + '…' : name}</span>
              <i><u style={{ width: Math.round((world.hc(dept) / cap) * 100) + '%', background: z.color }} /></i>
              <b>{world.hc(dept)}/{cap}</b>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function Infra() {
  const feeds = Object.entries(world.feeds)
  return (
    <section className="card">
      <h3>INFRAESTRUCTURA <span className={'tag ' + (world.rt ? 'up' : 'down')}>{world.rt ? 'tiempo real activo' : 'sin canal en directo'}</span></h3>
      <div className="kv">
        <span>Datos de mercado OKX (ms)</span><b>{world.lat.binance}</b>
        <span>Base de datos (ms)</span><b>{world.lat.db}</b>
        <span>Ciclo del servidor</span><b>{n2(world.lat.tick / 1000, 1)} s</b>
        <span>Último ciclo</span><b>{world.lastTick ? 'hace ' + Math.max(0, Math.round((Date.now() - world.lastTick) / 1000)) + ' s' : '—'}</b>
      </div>
      <div className="feeds">
        {feeds.map(([k, f]) => <span key={k} className={f.ok ? 'ok' : 'bad'}>{f.ok ? '●' : '○'} {k} {f.ok ? f.ms + ' ms' : 'fallo'}</span>)}
      </div>
    </section>
  )
}

/** Beneficio de hoy, de la semana (desde el lunes), del mes y total, en euros y en % sobre su base. Dias en UTC. */
export function profits() {
  const eq = world.equity()
  const c0 = world.capital0
  const now = new Date()
  const today = now.toISOString().slice(0, 10)
  const dow = (now.getUTCDay() + 6) % 7
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - dow)).toISOString().slice(0, 10)
  const month = today.slice(0, 8) + '01'
  const base = (from: string) => {
    const before = world.daily.filter(r => r.day < from)
    if (before.length) return before[before.length - 1].close
    const first = world.daily.find(r => r.day >= from)
    return first ? first.open : c0
  }
  const mk = (b: number) => ({ eur: eq - b, pct: b ? ((eq - b) / b) * 100 : 0 })
  return { hoy: mk(world.dayStart || c0), sem: mk(base(monday)), mes: mk(base(month)), tot: mk(c0) }
}
