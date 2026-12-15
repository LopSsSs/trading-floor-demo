// La descarga de precios es la misma que usa el servidor: se reutiliza su modulo.
// Solo se usa como respaldo cuando el WebSocket de precios no responde.
export { fetchPrices } from '../../supabase/functions/tf/data.ts'
