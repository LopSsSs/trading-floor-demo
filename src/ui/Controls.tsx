import { useState } from 'react'
import { controls } from '../lib/engine'
import { world } from '../lib/world'

export function Controls() {
  const [open, setOpen] = useState(false)
  const st = world.status
  return (
    <>
      <div className="bar">
        <button className={st === 'rest' ? 'on' : ''} onClick={() => controls.rest()}>Descanso</button>
        <button onClick={() => controls.pause()}>Pausar todo</button>
        <button onClick={() => controls.resume()}>Reabrir</button>
        <button className="kill" onClick={() => { if (confirm('Cerrar todas las posiciones y apagar la oficina?')) controls.kill() }}>Kill switch</button>
        <button onClick={() => setOpen(true)}>Ajustes</button>
      </div>
      {open && <Settings onClose={() => setOpen(false)} />}
    </>
  )
}

function Settings({ onClose }: { onClose: () => void }) {
  const l = world.limits
  const [v, setV] = useState({ risk: l.riskPct * 100, day: l.dailyLoss * 100, dd: l.killDD * 100, asset: l.maxAsset * 100 })
  const field = (k: keyof typeof v, label: string) => (
    <label>{label}<input type="number" step="0.5" value={v[k]} onChange={e => setV({ ...v, [k]: +e.target.value })} /></label>
  )
  const apply = async () => {
    await controls.limits({ riskPct: v.risk / 100, dailyLoss: v.day / 100, killDD: v.dd / 100, maxAsset: v.asset / 100 })
    onClose()
  }
  return (
    <div className="modal" onClick={onClose}>
      <div className="dlg" onClick={e => e.stopPropagation()}>
        <h3>AJUSTES DE RIESGO</h3>
        {field('risk', 'Riesgo por operación (%)')}
        {field('day', 'Pérdida diaria máxima (%)')}
        {field('dd', 'Caída que apaga todo (%)')}
        {field('asset', 'Máximo en un solo activo (%)')}
        <div className="dlgbtns">
          <button onClick={apply}>Guardar</button>
          <button onClick={() => { if (confirm('Borrar la cartera y empezar de cero?')) { controls.reset().then(onClose) } }}>Reiniciar simulación</button>
          <button onClick={onClose}>Cerrar</button>
        </div>
        <p className="muted">Simulación con dinero ficticio. No es asesoramiento financiero.</p>
      </div>
    </div>
  )
}

export function ModeSwitch() {
  const [open, setOpen] = useState(false)
  const days = world.startedAt ? (Date.now() - world.startedAt) / 86400000 : 0
  const eq = world.equity()
  const dd = world.peak ? (1 - eq / world.peak) * 100 : 0
  const checks: [string, boolean, string][] = [
    ['Al menos 30 días en simulación', days >= 30, days.toFixed(1) + ' días'],
    ['Al menos 100 operaciones cerradas', world.tradesTotal >= 100, world.tradesTotal + ' operaciones'],
    ['Resultado positivo', eq > world.capital0, ((eq / world.capital0 - 1) * 100).toFixed(2) + ' %'],
    ['Caída desde máximo menor del 8 %', dd < 8, dd.toFixed(2) + ' %'],
    ['Conexión con un exchange', false, 'no implementada'],
  ]
  return (
    <>
      <div className="mode">
        <button className="on">SIMULADO</button>
        <button className="lock" onClick={() => setOpen(true)}>REAL 🔒</button>
      </div>
      {open && (
        <div className="modal" onClick={() => setOpen(false)}>
          <div className="dlg" onClick={e => e.stopPropagation()}>
            <h3>MODO DINERO REAL: BLOQUEADO</h3>
            <p className="muted">Ahora todo opera con dinero ficticio. Para pasar a dinero real tienen que cumplirse estas condiciones, medidas con la simulación que corre en el servidor:</p>
            {checks.map(([t, ok, v]) => <label key={t} className={ok ? 'up' : 'down'}><span>{ok ? '✓' : '✗'} {t}</span><b>{v}</b></label>)}
            <p className="muted">Las estrategias se han buscado probando miles de combinaciones con datos pasados; que una pase las pruebas no garantiza que gane dinero real. Con dinero real puedes perder todo lo que pongas.</p>
            <p className="muted">Falta además conectar un exchange (con claves solo de trading, sin retiradas) y empezar con importes mínimos. Dime con qué exchange quieres operar y lo preparo con la red de pruebas primero.</p>
            <div className="dlgbtns"><button onClick={() => setOpen(false)}>Entendido</button></div>
          </div>
        </div>
      )}
    </>
  )
}
