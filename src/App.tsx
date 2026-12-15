import { useCallback, useEffect, useState } from 'react'
import { boot } from './lib/engine'
import { logout } from './lib/auth'
import { world } from './lib/world'
import { MAJORS } from './lib/types'
import { Floor } from './ui/Floor'
import { Chat, Feed, Portfolio, Training } from './ui/Panels'
import { Ranking } from './ui/Ranking'
import { AgentPanel } from './ui/AgentPanel'
import { ExchangePanel } from './ui/ExchangePanel'
import { PressPanel } from './ui/Press'
import { Controls, ModeSwitch } from './ui/Controls'
import { EquityChart, Infra, Market, RiskPanel, Staffing, profits } from './ui/Live'
import './App.css'

const n0 = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 0 })
const n2 = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 2, minimumFractionDigits: 2 })
const eur = (n: number) => (n >= 0 ? '+' : '') + n2(n) + ' €'
const seenKey = () => 'tf_first_trade_seen_' + world.startedAt
const readSeen = () => { try { return localStorage.getItem(seenKey()) === '1' } catch { return false } }
const LABEL: Record<string, string> = { loading: 'CARGANDO', running: 'EN MARCHA', paused: 'EN PAUSA', rest: 'DESCANSO', killed: 'APAGADO (KILL SWITCH)' }

export default function App() {
  const [, force] = useState(0)
  const [sel, setSel] = useState<number | null>(null)
  // Aviso de la primera operacion cerrada de la sala: se queda hasta que se pulsa "Entendido" (se recuerda por simulacion).
  const [, setAck] = useState(0)
  const onSelect = useCallback((id: number | null) => {
    setSel(id)
    // En movil el escenario (donde se abre la ficha) queda arriba: se lleva a la vista.
    if (id !== null) document.querySelector('.stage')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  useEffect(() => {
    boot()
    const off = world.subscribe(() => force(v => v + 1))
    const t = setInterval(() => force(v => v + 1), 1000)
    return () => { off(); clearInterval(t) }
  }, [])

  const eq = world.equity()
  const pf = profits()
  const dd = world.peak ? (1 - eq / world.peak) * 100 : 0
  const agent = sel !== null ? world.agents[sel] : null
  const firstTrade = world.tradesTotal > 0 && world.closed.length ? world.closed[world.closed.length - 1] : null
  const showFirst = !!firstTrade && !readSeen()
  useEffect(() => {
    if (!showFirst) return
    const old = document.title
    document.title = '🔔 Primera operación cerrada · ' + old
    return () => { document.title = old }
  }, [showFirst])

  return (
    <div className="app">
      <header>
        <div className="brand">TRADING FLOOR <span>laboratorio de agentes de IA</span></div>
        <ModeSwitch />
        <button className="riskbadge logout" onClick={logout} title="Cerrar sesión">Salir</button>
        <div className="badge">PRECIOS REALES · DINERO FICTICIO</div>
        <span className={'riskbadge ' + (world.macro.label === 'RISK-ON' ? 'on' : world.macro.label === 'RISK-OFF' ? 'off' : '')}>{world.macro.label}</span>
        {world.macro.fng !== null && <span className="riskbadge">F&G {world.macro.fng} · {world.macro.fngLabel}</span>}
        <span className="riskbadge">Operaciones {world.tradesTotal}</span>
        <div className="stats">
          <div><small>CAPITAL</small><b>{n0(eq)} €</b></div>
          {([['HOY', pf.hoy], ['SEMANA', pf.sem], ['MES', pf.mes], ['TOTAL', pf.tot]] as [string, { eur: number; pct: number }][]).map(([k, v]) => (
            <div key={k}><small>BENEFICIO {k}</small><b className={v.eur >= 0 ? 'up' : 'down'}>{v.eur >= 0 ? '+' : ''}{n2(v.eur)} €</b><em className={v.eur >= 0 ? 'up' : 'down'}>{v.pct >= 0 ? '+' : ''}{n2(v.pct)} %</em></div>
          ))}
          <div><small>CAÍDA</small><b className={dd > 6 ? 'down' : ''}>{n2(dd)} %</b></div>
          <div><small>PROBADAS</small><b>{n0(world.stats.tested)}</b></div>
          <div><small>SERVIDOR</small><b className={world.online ? 'up' : 'down'}>{world.online ? (world.lastTick ? 'hace ' + Math.max(0, Math.round((Date.now() - world.lastTick) / 1000)) + ' s' : 'conectado') : 'SIN CONEXIÓN'}</b></div>
          <div><small>ESTADO</small><b className={world.status === 'killed' ? 'down' : 'up'}>{LABEL[world.status]}</b></div>
        </div>
      </header>
      <main>
        <div className="stage">
          <Floor selId={sel} onSelect={onSelect} />
          <div className="prices">
            {Object.entries(world.prices).filter(([k]) => MAJORS.includes(k)).map(([k, v]) => <span key={k}>{k.replace('EUR', '')} <b>{v >= 100 ? n0(v) : v.toFixed(3)}</b></span>)}
          </div>
          {agent && <AgentPanel key={agent.id} agent={agent} onClose={() => setSel(null)} />}
          {showFirst && firstTrade && (
            <div className="firstbanner" role="status">
              <b>🔔 Primera operación cerrada</b>
              <span>
                {firstTrade.side === 1 ? 'Compra' : 'Venta en corto'} de {firstTrade.asset.replace('EUR', '')}, cierre por «{firstTrade.reason}»:
                simulación normal <b className={firstTrade.pnl >= 0 ? 'up' : 'down'}>{eur(firstTrade.pnl)}</b>
                {firstTrade.ex ? <> · en OKX con comisiones <b className={firstTrade.ex.pnl >= 0 ? 'up' : 'down'}>{eur(firstTrade.ex.pnl)}</b></> : null}.
                {world.tradesTotal > 1 ? ' Ya van ' + world.tradesTotal + ' cerradas.' : ''}
              </span>
              <button onClick={() => { try { localStorage.setItem(seenKey(), '1') } catch { /* sin almacenamiento: el aviso vuelve al recargar */ } setAck(v => v + 1) }}>Entendido</button>
            </div>
          )}
          {world.status === 'loading' && (
            <div className="loading">
              <p>{world.loadMsg}</p>
              <i><u style={{ width: Math.round(world.loadPct * 100) + '%' }} /></i>
            </div>
          )}
          <div className="legend"><span><i className="dot real" /> Todos los agentes son reales (trabajan con datos del motor)</span><span>Naves del sur: <b style={{ color: '#2fd37a' }}>verde</b> gana · <b style={{ color: '#e5534b' }}>rojo</b> pierde · <b style={{ color: '#ffd84d' }}>amarillo</b> lista para subir · <b style={{ color: '#ff9f43' }}>naranja</b> ya aprobó candidatas · <b style={{ color: '#b6ff3b' }}>destello</b> acaba de aprobar una</span></div>
          <Controls />
        </div>
        <aside>
          <Chat />
          <Ranking onOpen={onSelect} />
          <ExchangePanel />
          <PressPanel />
          <EquityChart />
          <Market />
          <RiskPanel />
          <Portfolio />
          <Training />
          <Staffing />
          <Infra />
          <Feed />
        </aside>
      </main>
      <footer>Simulación 24 h en el servidor, con dinero ficticio sobre precios reales de OKX (solo BTC y ETH). Contenido educativo. No es asesoramiento financiero. Las estrategias aprobadas no garantizan resultados.</footer>
    </div>
  )
}
