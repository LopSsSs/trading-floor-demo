import { Component, StrictMode, useEffect, useState } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { Login } from './ui/Login'
import { hasSession } from './lib/auth'

class Boundary extends Component<{ children: ReactNode }, { error: string }> {
  state = { error: '' }
  static getDerivedStateFromError(e: Error) { return { error: String(e && e.message ? e.message : e) } }
  componentDidCatch(e: Error, info: ErrorInfo) { console.error(e, info) }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div style={{ padding: 24, color: '#eef1ea', fontFamily: 'Arial, sans-serif' }}>
        <h3 style={{ color: '#b6ff3b' }}>Algo falló al dibujar la pantalla</h3>
        <p style={{ color: '#aab2a8' }}>{this.state.error}</p>
        <button onClick={() => location.reload()} style={{ padding: '8px 14px' }}>Recargar</button>
      </div>
    )
  }
}

/** Solo se monta la oficina (y se conecta al servidor) cuando hay sesion. */
function Gate() {
  const [state, setState] = useState<'check' | 'out' | 'in'>('check')
  useEffect(() => { hasSession().then(ok => setState(ok ? 'in' : 'out')).catch(() => setState('out')) }, [])
  if (state === 'check') return null
  if (state === 'out') return <Login onOk={() => setState('in')} />
  return <App />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Boundary>
      <Gate />
    </Boundary>
  </StrictMode>,
)
