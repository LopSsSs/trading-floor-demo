import { useState } from 'react'
import { COIN_NAME, MAJORS } from '../lib/types'
import { askDevil } from '../lib/sync'
import { plain } from '../lib/chat'
import { world } from '../lib/world'

// Sentimiento: las 5 que resume Prensa. Abogado del diablo: cualquiera de las 20.
const COINS = MAJORS.map(a => a.replace('EUR', ''))
const ALL = Object.keys(COIN_NAME)
const ago = (t: number) => {
  const m = Math.max(0, Math.round((Date.now() - t) / 60000))
  return m < 60 ? 'hace ' + m + ' min' : 'hace ' + Math.round(m / 60) + ' h'
}
const MOOD: Record<string, string> = { '-2': 'muy negativo', '-1': 'negativo', '0': 'neutro', '1': 'positivo', '2': 'muy positivo' }

/** Prensa e investigacion: resumen horario, sentimiento por moneda, titulares y abogado del diablo. */
export function PressPanel() {
  const [coin, setCoin] = useState('')
  const [busy, setBusy] = useState(false)
  const [out, setOut] = useState<Record<string, string>>({})
  const [open, setOpen] = useState(false)
  const p = world.press

  const devil = async (c: string) => {
    setCoin(c)
    const auto = p && p.devil[c]
    if (out[c] || auto) return
    setBusy(true)
    const r = await askDevil(c)
    setOut(o => ({ ...o, [c]: 'text' in r ? r.text : 'No disponible: ' + r.error }))
    setBusy(false)
  }
  const shown = coin ? out[coin] || (p && p.devil[coin] ? p.devil[coin].text : '') : ''

  return (
    <section className="card">
      <h3>PRENSA E INVESTIGACIÓN <span className="tag">{p ? 'repaso ' + ago(p.at) : 'sin repaso aún'} · solo informa</span></h3>
      {!p && <p className="muted">El primer repaso de noticias llega en unos minutos (se repite cada hora).</p>}
      {p && (
        <>
          <p className="press-sum">{p.summary}</p>
          <div className="mood">
            {COINS.map(c => {
              const s = p.sent[c] || { s: 0, why: '' }
              return <span key={c} className={'moodc s' + s.s} title={s.why}>{c} {s.s > 0 ? '+' : ''}{s.s}<small>{MOOD[String(s.s)]}</small></span>
            })}
          </div>
          {p.risks.length > 0 && <ul className="risks">{p.risks.map((r, i) => <li key={i}>{r}</li>)}</ul>}
          <button className="linkbtn" onClick={() => setOpen(v => !v)}>{open ? 'Ocultar' : 'Ver'} titulares ({p.items.length})</button>
          {open && (
            <ul className="heads">
              {p.items.slice(0, 25).map((i, k) => <li key={k}><a href={i.link} target="_blank" rel="noreferrer">{i.title}</a> <small>{i.src}{i.at ? ' · ' + ago(i.at) : ''}</small></li>)}
            </ul>
          )}
        </>
      )}
      <h4 className="sub">Abogado del diablo</h4>
      <p className="muted">Antes de enamorarte de una moneda: los 5 principales argumentos bajistas y riesgos estructurales.{p && Object.keys(p.devil).length ? ' Ya revisadas por tener posición abierta: ' + Object.keys(p.devil).join(', ') + '.' : ''}</p>
      <div className="chips">
        {ALL.map(c => <button key={c} className={coin === c ? 'on' : ''} disabled={busy} onClick={() => devil(c)}>{c}{p && p.devil[c] ? ' ●' : ''}</button>)}
      </div>
      {busy && <p className="muted">Buscando argumentos en contra de {COIN_NAME[coin]}…</p>}
      {shown && <p className="devil">{plain(shown)}</p>}
    </section>
  )
}
