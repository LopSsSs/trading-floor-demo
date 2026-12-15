export interface Zone {
  id: string
  label: string
  x: number
  y: number
  w: number
  h: number
  dark?: boolean
  color: string
  kind: 'desks' | 'table' | 'classroom' | 'racks' | 'lounge' | 'cafe' | 'gym' | 'games'
  cols?: number
  rows?: number
  agents: number
  role: string
  /** Color del suelo; si falta, el gris claro de oficina. */
  floor?: string
  /** Departamento al que pertenecen sus puestos (si falta, el propio id de la sala). Un departamento puede ocupar varias salas. */
  dept?: string
  /** Numero del primer puesto de esta sala dentro de su departamento. */
  seatBase?: number
  /** Sala con muchas mesas: se dibujan con imagenes precalculadas (misma apariencia). */
  lite?: boolean
}
/** Departamento de una sala. */
export const deptOf = (z: Zone): string => z.dept ?? z.id

// Plano en casillas (96 x 50), compacto: cada sala mide lo que necesita su gente (225 agentes desde el 24-10-2026) y los bloques encajan sin
// huecos: cuatro franjas a la izquierda (62 de ancho) y dos columnas altas a la derecha (zen + cafeteria + comite, e I+D + gimnasio + infra).
export const ZONES: Zone[] = [
  // Franja 1 (y 0-9)
  { id: 'trading', label: 'SALA DE TRADING', x: 0, y: 0, w: 18, h: 9, color: '#b6ff3b', kind: 'desks', cols: 6, rows: 2, agents: 12, role: 'Trader de ejecución' },
  { id: 'riesgos', label: 'RIESGOS', x: 18, y: 0, w: 12, h: 9, color: '#ff5a4d', kind: 'desks', cols: 4, rows: 2, agents: 8, role: 'Analista de riesgos' },
  { id: 'macro', label: 'MACROECONOMÍA', x: 30, y: 0, w: 12, h: 9, color: '#5ad1ff', kind: 'desks', cols: 4, rows: 2, agents: 8, role: 'Analista macro' },
  { id: 'apoyo', label: 'APOYO A TRADERS', x: 42, y: 0, w: 10, h: 9, color: '#9be36b', kind: 'desks', cols: 3, rows: 2, agents: 6, role: 'Apoyo a traders' },
  { id: 'derivados', label: 'DERIVADOS', x: 52, y: 0, w: 10, h: 9, color: '#ff9f43', kind: 'desks', cols: 3, rows: 2, agents: 6, role: 'Analista de derivados' },
  // Franja 2 (y 9-19): estrategias y los dos departamentos de velas de 15 min (operan con la cuenta de la Sala)
  { id: 'mesa', label: 'MESA DE ESTRATEGIAS', x: 0, y: 9, w: 15.5, h: 10, color: '#b6ff3b', kind: 'desks', cols: 5, rows: 2, agents: 10, role: 'Estratega' },
  { id: 'minadas', label: 'MESA DE ESTRATEGIAS MINADAS', x: 15.5, y: 9, w: 15.5, h: 10, color: '#d4ff7a', kind: 'desks', cols: 5, rows: 2, agents: 10, role: 'Curador de estrategias minadas' },
  { id: 'relampago', label: 'RELÁMPAGO (VELAS 15 MIN)', x: 31, y: 9, w: 15.5, h: 10, color: '#ffd84d', kind: 'desks', cols: 5, rows: 2, agents: 10, role: 'Trader de velas de 15 min (3 indicadores)' },
  { id: 'centella', label: 'CENTELLA (VELAS 15 MIN)', x: 46.5, y: 9, w: 15.5, h: 10, color: '#ff9f43', kind: 'desks', cols: 5, rows: 2, agents: 10, role: 'Trader de velas de 15 min (2 indicadores)' },
  // Franja 3 (y 19-29)
  { id: 'academia', label: 'ACADEMIA', x: 0, y: 19, w: 16, h: 10, color: '#ffd84d', kind: 'classroom', agents: 7, role: 'Formador / alumno', floor: '#ece4cc' },
  { id: 'bienestar', label: 'BIENESTAR', x: 16, y: 19, w: 18, h: 10, color: '#8bffd9', kind: 'lounge', agents: 6, role: 'Bienestar', floor: '#e4dab9' },
  { id: 'prensa', label: 'PRENSA E INVESTIGACIÓN', x: 34, y: 19, w: 14, h: 10, color: '#ff8fb1', kind: 'desks', cols: 3, rows: 2, agents: 5, role: 'Analista de prensa' },
  { id: 'coberturas', label: 'COBERTURAS Y OPCIONES', x: 48, y: 19, w: 14, h: 10, color: '#7aa2ff', kind: 'desks', cols: 3, rows: 2, agents: 6, role: 'Especialista en coberturas' },
  // Franja 4 (y 29-50). Granja e Incubadora I+D 2: salas `lite` (sus mesas se dibujan con imagenes precalculadas, misma apariencia).
  { id: 'granja-a', dept: 'granja', seatBase: 0, lite: true, label: 'GRANJA DE PRUEBAS · A', x: 0, y: 29, w: 19, h: 11, color: '#ff5a4d', kind: 'desks', cols: 6, rows: 4, agents: 24, role: 'Probador de la granja', floor: '#e6e2da' },
  { id: 'mineria', label: 'MINERÍA ALGOMAKER', x: 0, y: 40, w: 19, h: 10, dark: true, color: '#b6ff3b', kind: 'desks', cols: 6, rows: 1, agents: 6, role: 'Minero de estrategias' },
  { id: 'id2-a', dept: 'id2', seatBase: 0, lite: true, label: 'INCUBADORA I+D 2 · A', x: 19, y: 29, w: 19, h: 13, color: '#00e5ff', kind: 'desks', cols: 6, rows: 5, agents: 30, role: 'Trader de I+D (incubadora 2)', floor: '#dfe6e8' },
  { id: 'analisis', label: 'ANÁLISIS', x: 19, y: 42, w: 10, h: 8, color: '#ffd84d', kind: 'desks', cols: 2, rows: 1, agents: 2, role: 'Analista técnico' },
  { id: 'arbitraje', label: 'ARBITRAJE', x: 29, y: 42, w: 9, h: 8, color: '#ff7ad9', kind: 'desks', cols: 2, rows: 1, agents: 2, role: 'Analista de arbitraje' },
  { id: 'juegos', label: 'SALA DE JUEGOS', x: 38, y: 29, w: 16, h: 13, color: '#ff9f43', kind: 'games', agents: 3, role: 'Sala de juegos' },
  { id: 'quant', label: 'EQUIPO QUANT', x: 54, y: 29, w: 8, h: 13, color: '#8bffd9', kind: 'desks', cols: 2, rows: 2, agents: 4, role: 'Quant' },
  { id: 'pruebas', label: 'SALA DE PRUEBAS', x: 38, y: 42, w: 12, h: 8, color: '#ff5a4d', kind: 'desks', cols: 2, rows: 1, agents: 2, role: 'Probador (backtesting)' },
  { id: 'direccion', label: 'DIRECCIÓN', x: 50, y: 42, w: 12, h: 8, color: '#ffffff', kind: 'desks', cols: 2, rows: 1, agents: 2, role: 'Dirección' },
  // Columna A (x 62-78)
  { id: 'zen', label: 'ZONA ZEN', x: 62, y: 0, w: 16, h: 26, color: '#8bffd9', kind: 'lounge', agents: 3, role: 'Zona zen', floor: '#ddd3ba' },
  { id: 'cafe', label: 'CAFETERÍA', x: 62, y: 26, w: 16, h: 16, color: '#ffb36b', kind: 'cafe', agents: 0, role: 'Cafetería' },
  { id: 'comite', label: 'COMITÉ', x: 62, y: 42, w: 16, h: 8, color: '#c58bff', kind: 'table', agents: 6, role: 'Miembro del comité' },
  // Columna B (x 78-96). I+D: los 30 primeros puestos son la incubadora (un agente por estrategia); los 4 ultimos, investigacion.
  { id: 'id', label: 'I+D', x: 78, y: 0, w: 18, h: 26, color: '#00e5ff', kind: 'desks', cols: 6, rows: 6, agents: 34, role: 'Trader de I+D (incubadora)' },
  { id: 'gimnasio', label: 'GIMNASIO', x: 78, y: 26, w: 18, h: 16, color: '#ff7a7a', kind: 'gym', agents: 0, role: 'Gimnasio', floor: '#d9bd8c' },
  { id: 'infra', label: 'INFRAESTRUCTURA', x: 78, y: 42, w: 18, h: 8, dark: true, color: '#5ad1ff', kind: 'racks', agents: 3, role: 'Ingeniero de sistemas' },
]

export const MAP_W = 96
export const MAP_H = 50
/** Departamento con el que el servidor firma los mensajes del registro de una sala (hoy cada departamento firma con su propio id). */
export const logDept = (d: string) => d
export const zoneById = (id: string): Zone => ZONES.find(z => z.id === id) as Zone

/** Posiciones (centro de mesa) de los puestos de una zona. */
export function deskSpots(z: Zone): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = []
  if (z.kind === 'desks') {
    const cols = z.cols as number
    const rows = z.rows as number
    const px = (z.w - 2) / cols
    const py = Math.min(3.4, (z.h - 2.4) / rows)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) out.push({ x: z.x + 1 + px * (c + 0.5), y: z.y + 1.6 + py * r + 0.6 })
    }
  } else if (z.kind === 'table') {
    const cx = z.x + z.w / 2
    const cy = z.y + z.h / 2
    for (let i = 0; i < z.agents; i++) {
      const a = (i / z.agents) * Math.PI * 2
      out.push({ x: cx + Math.cos(a) * 3.2, y: cy + Math.sin(a) * 1.8 })
    }
  } else if (z.kind === 'classroom') {
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) out.push({ x: z.x + 3 + c * 3, y: z.y + 4 + r * 3 })
  } else if (z.kind === 'racks') {
    for (let i = 0; i < z.agents; i++) out.push({ x: z.x + 3 + i * 4, y: z.y + 4 })
  } else if (z.kind === 'games') {
    for (let i = 0; i < z.agents; i++) out.push({ x: z.x + 4 + i * 4, y: z.y + 9 })
  } else if (z.id === 'zen') {
    // Sentados en los cojines de la plataforma de meditación.
    for (let i = 0; i < z.agents; i++) out.push({ x: z.x + 5 + i * 3, y: z.y + 18.5 })
  } else if (z.kind === 'lounge') {
    for (let i = 0; i < z.agents; i++) out.push({ x: z.x + 2.5 + (i % 3) * 5, y: z.y + 3 + Math.floor(i / 3) * 4 })
  }
  return out
}

export function randomPointIn(z: Zone, r: () => number): { x: number; y: number } {
  return { x: z.x + 1.5 + r() * (z.w - 3), y: z.y + 1.5 + r() * (z.h - 3) }
}

export const FLAVOR: Record<string, string[]> = {
  trading: ['Vigilo el libro de órdenes.', 'Mi stop manda, no mi opinión.', 'Sin stop loss no hay operacion.', 'Paciencia: el edge sale a la larga.'],
  riesgos: ['Reviso exposición por activo.', 'Limite diario controlado.', 'Maximo 30 % en un solo activo.'],
  macro: ['Miro el régimen de mercado.', 'La tendencia manda en 4h.', 'Sin catalizadores hoy.'],
  analisis: ['Medimos volatilidad.', 'Confluencia de medias en 4h.', 'Marco superior primero.'],
  comite: ['Revisamos las candidatas.', 'Aprobar es caro: hay que justificarlo.', 'Que demuestre fuera de muestra.'],
  mineria: ['Otra tanda de candidatas.', 'Generando parámetros nuevos.', 'Buscando aguja en un pajar.'],
  quant: ['Comparo Sharpe entre tramos.', 'El sobreajuste es el enemigo.', 'Más muestra, menos fe.'],
  derivados: ['ATR sube: ajusto stops.', 'Volatilidad en expansion.', 'Vigilo la volatilidad.'],
  arbitraje: ['Correlación BTC/ETH estable.', 'Sin diferencias que explotar.', 'Miro spreads entre pares.'],
  coberturas: ['Calculo la exposición neta.', 'Reviso el delta de la cartera.', 'Una cobertura barata ahora no existe.'],
  apoyo: ['Preparo el informe del día.', 'Cartera al día.', 'Resumen listo para el equipo.'],
  infra: ['Datos sincronizados.', 'Latencia normal.', 'Servidores estables.'],
  mesa: ['Ordeno las ideas por familia.', 'Esta idea necesita más muestra.', 'Mapa de estrategias actualizado.'],
  minadas: ['Archivo las descartadas.', 'Catalogo las candidatas minadas.', 'Esta ya la habíamos probado.'],
  pruebas: ['Backtest en tres tramos.', 'Tramo ciego, sin trampas.', 'Comisiones y deslizamiento incluidos.'],
  relampago: ['Espero el cierre de la vela de 15 min.', 'Stop a 1,5 ATR, objetivo a 2R.', 'Tres indicadores, ninguna prisa.', 'Con la cuenta de la Sala: cada euro cuenta.'],
  centella: ['Solo dos indicadores: Ichimoku y RSI.', 'Entro al cerrar la vela, nunca antes.', 'Si llega la señal contraria, salgo.', 'Las comisiones comen en 15 min: pocas y buenas.'],
  academia: ['Repaso lo aprendido.', 'Lección: fines de semana flojos.', 'Estudiando gestión de riesgo.'],
  direccion: ['Reviso los números del día.', 'Decido dónde ampliar plantilla.', 'El riesgo manda sobre el beneficio.'],
  juegos: ['Una partida rápida.', 'Revancha de ping-pong.', 'Desconectar rinde.'],
  zen: ['Respiro y vuelvo.', 'Cinco minutos de calma.'],
  id: ['Mi estrategia está en el banquillo: a demostrar.', 'Riesgo pequeño, datos reales.', '20 operaciones y se decide.', 'Pruebo algo distinto a los cruces de medias.'],
  prensa: ['Leo los titulares del día.', 'Busco el riesgo que nadie mira.', 'Abogado del diablo listo.'],
  bienestar: ['Respira. El mercado seguirá ahí.', 'El cuerpo también opera.', 'Estiramientos de cinco minutos.'],
}

export const BREAK_LINES = [
  'Paso por el gimnasio: el cuerpo también opera.',
  'Café y vuelvo a la pantalla.',
  'Necesito despejarme un momento.',
  'Cinco minutos de descanso.',
  'Me estiro y sigo.',
]

// ---- Muros, puertas y rutas ----
export interface WallSeg {
  orient: 'h' | 'v'   // h: recorre x a y fija; v: recorre y a x fija
  c: number           // coordenada fija
  from: number
  to: number
  kind: 'back' | 'front' | 'inner'
  doors: number[]     // centros de puerta a lo largo del eje
}
export interface Door { a: string; b: string; x: number; y: number; orient: 'h' | 'v' }

export const WALLS: WallSeg[] = []
export const DOORS: Door[] = []
export const DOOR_W = 2.4

function link(a: Zone, b: Zone, orient: 'h' | 'v', c: number, lo: number, hi: number) {
  const len = hi - lo
  if (len <= 0) return
  const doors = len >= 20 ? [lo + len / 4, lo + (3 * len) / 4] : [lo + len / 2]
  WALLS.push({ orient, c, from: lo, to: hi, kind: 'inner', doors })
  for (const d of doors) DOORS.push({ a: a.id, b: b.id, orient, x: orient === 'h' ? d : c, y: orient === 'h' ? c : d })
}

function buildWalls() {
  for (const a of ZONES) {
    for (const b of ZONES) {
      if (a === b) continue
      if (a.y + a.h === b.y) link(a, b, 'h', b.y, Math.max(a.x, b.x), Math.min(a.x + a.w, b.x + b.w))
      if (a.x + a.w === b.x) link(a, b, 'v', b.x, Math.max(a.y, b.y), Math.min(a.y + a.h, b.y + b.h))
    }
    if (a.y === 0) WALLS.push({ orient: 'h', c: 0, from: a.x, to: a.x + a.w, kind: 'back', doors: [] })
    if (a.x === 0) WALLS.push({ orient: 'v', c: 0, from: a.y, to: a.y + a.h, kind: 'back', doors: [] })
    if (a.x + a.w === MAP_W) WALLS.push({ orient: 'v', c: MAP_W, from: a.y, to: a.y + a.h, kind: 'front', doors: [] })
    // Muro delantero en todo borde inferior que no da a otra sala.
    if (!ZONES.some(b => b.y === a.y + a.h && b.x < a.x + a.w && b.x + b.w > a.x)) WALLS.push({ orient: 'h', c: a.y + a.h, from: a.x, to: a.x + a.w, kind: 'front', doors: [] })
  }
}
buildWalls()

export function zoneAt(x: number, y: number): Zone {
  for (const z of ZONES) if (x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) return z
  return ZONES[0]
}

function nearestDoor(a: string, b: string, x: number, y: number): Door | null {
  let best: Door | null = null
  let bd = Infinity
  for (const d of DOORS) {
    if (!((d.a === a && d.b === b) || (d.a === b && d.b === a))) continue
    const dist = Math.hypot(d.x - x, d.y - y)
    if (dist < bd) { bd = dist; best = d }
  }
  return best
}

/** Camino de zonas (busqueda en anchura) entre dos zonas conectadas por puertas. */
function zonePath(from: string, to: string): string[] {
  if (from === to) return [from]
  const prev: Record<string, string> = {}
  const queue = [from]
  prev[from] = ''
  while (queue.length) {
    const cur = queue.shift() as string
    if (cur === to) break
    for (const d of DOORS) {
      const nxt = d.a === cur ? d.b : d.b === cur ? d.a : ''
      if (nxt && !(nxt in prev)) { prev[nxt] = cur; queue.push(nxt) }
    }
  }
  if (!(to in prev)) return [from, to]
  const out = [to]
  while (out[0] !== from) out.unshift(prev[out[0]])
  return out
}

/** Puntos intermedios (puertas) para ir de (x,y) a (tx,ty) sin atravesar muros. */
export function pathTo(x: number, y: number, tx: number, ty: number): { x: number; y: number }[] {
  const zs = zonePath(zoneAt(x, y).id, zoneAt(tx, ty).id)
  const out: { x: number; y: number }[] = []
  let cx = x
  let cy = y
  for (let i = 0; i + 1 < zs.length; i++) {
    const d = nearestDoor(zs[i], zs[i + 1], cx, cy)
    if (!d) continue
    out.push({ x: d.x, y: d.y })
    cx = d.x
    cy = d.y
  }
  out.push({ x: tx, y: ty })
  return out
}
