// Acceso privado: la contraseña se cambia por un token firmado del motor (dura 30 dias y se guarda en este navegador).
// Sin sesion el motor no da ningun dato ni acepta ordenes, asi que la contraseña protege de verdad, no solo la pantalla.
const KEY = 'tf_token'
/** Direccion del motor: vacia = mismo origen (Caddy reenvia /api). Para desarrollo local: VITE_API_URL. */
export const API: string = (import.meta.env.VITE_API_URL as string | undefined) || ''

let token = ''
try { token = localStorage.getItem(KEY) || '' } catch { /* navegador sin almacenamiento */ }

export function accessToken(): string { return token }

function setToken(t: string) {
  token = t
  try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY) } catch { /* sin almacenamiento */ }
}

/** Hay sesion si el motor acepta el token guardado. Sin conexion no se echa al usuario: se deja entrar y la pantalla avisa. */
export async function hasSession(): Promise<boolean> {
  if (!token) return false
  try {
    const r = await fetch(API + '/api/session', { headers: { Authorization: 'Bearer ' + token } })
    if (r.status === 401) { setToken(''); return false }
    return true
  } catch { return true }
}

export async function login(password: string): Promise<string> {
  try {
    const r = await fetch(API + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) })
    const j = await r.json().catch(() => ({}))
    if (j && j.ok && j.token) { setToken(j.token); return '' }
    return (j && j.error) || 'No se pudo entrar'
  } catch { return 'No se pudo contactar con el servidor' }
}

/** El motor rechazó el token (caducado o cambiado): se borra y se vuelve a pedir la contraseña. */
export function expire() {
  setToken('')
  location.reload()
}

export function logout() {
  expire()
}
