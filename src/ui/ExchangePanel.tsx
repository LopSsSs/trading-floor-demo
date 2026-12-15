import { world } from '../lib/world'

const z = (n: number) => (Math.abs(n) < 0.005 ? 0 : n)
const n2 = (n: number) => z(n).toLocaleString('es-ES', { maximumFractionDigits: 2, minimumFractionDigits: 2, useGrouping: true })
const eur = (n: number) => (z(n) >= 0 ? '+' : '') + n2(n) + ' €'
const pc = (n: number, d = 2) => (z(n) >= 0 ? '+' : '') + z(n).toLocaleString('es-ES', { maximumFractionDigits: d, minimumFractionDigits: d }) + ' %'
const rate = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 2, minimumFractionDigits: 2 }) + ' %'

function Row({ label, n, pnl, wins, ex }: { label: string; n: number; pnl: number; wins: number; ex?: boolean }) {
  const base = world.capital0 || 1500
  return (
    <tr className={ex ? 'kr' : ''}>
      <td>{label}</td>
      <td>{n}</td>
      <td className={pnl >= 0 ? 'up' : 'down'}>{eur(pnl)}</td>
      <td className={pnl >= 0 ? 'up' : 'down'}>{pc((pnl / base) * 100)}</td>
      <td>{n ? Math.round((wins / n) * 100) + ' %' : '—'}</td>
    </tr>
  )
}

/** La sala repetida en el exchange de destino (OKX, EUR): cuanto cambia el resultado con el libro de ordenes y las comisiones reales. */
export function ExchangePanel() {
  const k = world.ex
  const a = k ? k.all : null
  const f = k ? k.fees : null
  const name = k ? k.name : 'OKX'
  const diff = a ? a.pnl - a.main : 0
  return (
    <section className="card">
      <h3>{name.toUpperCase()} <span className="tag">simulación realista · EUR</span></h3>
      <p className="muted">Cada compra y venta de la sala se repite con el precio real del libro de órdenes de {name} y su comisión: mismas señales y mismos tamaños, solo cambia el coste de ejecutar. Es una estimación realista, no exacta: no incluye retrasos ni si {name} te deja operar cada moneda desde tu cuenta.</p>
      {!a || a.n === 0 ? (
        <p className="muted">Todavía no hay operaciones cerradas con precios de {name}. Se llena sola con las próximas (las que ya estaban abiertas no se repiten).</p>
      ) : (
        <>
          <table className="tbl krtbl">
            <thead><tr><th></th><th>Ops</th><th>Resultado</th><th>% cuenta</th><th>Aciertos</th></tr></thead>
            <tbody>
              <Row label="Simulación actual" n={a.n} pnl={a.main} wins={a.mw} />
              <Row label={name + ' (libro real)'} n={a.n} pnl={a.pnl} wins={a.w} ex />
            </tbody>
          </table>
          <p className="krnote">
            Con las mismas {a.n} operaciones, {name} difiere en <b className={diff >= 0 ? 'up' : 'down'}>{eur(diff)}</b> respecto a la simulación actual.
            Comisiones simuladas en {name}: <b>{n2(a.cost)} €</b>.
          </p>
          {a.n < 30 && <p className="krnote warn">Muestra pequeña ({a.n} operaciones): todavía no es concluyente.</p>}
          {k && k.approx > 0 && <p className="krnote warn">{k.approx} operaciones con precio aproximado ({name} no respondió o el libro no tenía fondo): puede haber algo de error.</p>}
        </>
      )}
      {f && (
        <p className="krnote muted">
          Supuestos: solo compras (cuenta spot, sin cortos ni apalancamiento) y comisión de {rate(f.taker * 100)} por cada lado en una orden a mercado (por límite, {rate(f.maker * 100)}).
          Es la tarifa de una cuenta de spot y derivados abierta, nivel Regular: con una cuenta solo spot sería más alta (0,20 % a mercado). <b>Confírmalo con tu cuenta.</b>
          {k && k.miss > 0 ? ' Sin datos de ' + name + ' en ' + k.miss + ' operaciones.' : ''}
          {k ? ' Desde ' + new Date(k.since).toLocaleDateString('es-ES') + '.' : ''}
        </p>
      )}
    </section>
  )
}
