import { useState } from 'react'
import type { FormEvent } from 'react'
import { login } from '../lib/auth'

/** Pantalla de acceso: sin la contraseña no se ve nada ni se puede operar. */
export function Login({ onOk }: { onOk: () => void }) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!pw || busy) return
    setBusy(true)
    const msg = await login(pw.trim())
    setBusy(false)
    if (msg) { setErr(msg); setPw('') } else onOk()
  }

  return (
    <div className="login">
      <form onSubmit={submit}>
        <h1>TRADING FLOOR</h1>
        <p>Acceso privado</p>
        <input type="password" autoFocus autoComplete="current-password" placeholder="Contraseña"
          value={pw} onChange={e => { setPw(e.target.value); setErr('') }} />
        <button type="submit" disabled={busy || !pw}>{busy ? 'Entrando...' : 'Entrar'}</button>
        {err && <em>{err}</em>}
      </form>
    </div>
  )
}
