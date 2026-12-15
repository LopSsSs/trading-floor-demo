import { useEffect, useRef } from 'react'
import { world } from '../lib/world'
import { drawFloor, fitCam } from './drawFloor'
import type { Cam } from './iso'
import { TH, TW } from './iso'

interface Props { selId: number | null; onSelect: (id: number | null) => void }

export function Floor({ selId, onSelect }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const cam = useRef<Cam>({ ox: 0, oy: 0, zoom: 0.5 })
  const size = useRef({ w: 0, h: 0 })
  const sel = useRef<number | null>(selId)
  sel.current = selId

  const zoomAt = (px: number, py: number, f: number) => {
    const c = cam.current
    const z = Math.min(3.5, Math.max(0.15, c.zoom * f))
    c.ox = px - ((px - c.ox) * z) / c.zoom
    c.oy = py - ((py - c.oy) * z) / c.zoom
    c.zoom = z
  }
  const zoomCenter = (f: number) => zoomAt(size.current.w / 2, size.current.h / 2, f)
  const reset = () => { cam.current = fitCam(size.current.w, size.current.h) }

  useEffect(() => {
    const cv = ref.current as HTMLCanvasElement
    const ctx = cv.getContext('2d') as CanvasRenderingContext2D
    let raf = 0
    let fitted = false
    const resize = () => {
      const r = cv.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      cv.width = Math.max(1, Math.floor(r.width * dpr))
      cv.height = Math.max(1, Math.floor(r.height * dpr))
      size.current = { w: r.width, h: r.height }
      if (!fitted && r.width > 0) { cam.current = fitCam(r.width, r.height); fitted = true }
    }
    resize()
    window.addEventListener('resize', resize)
    const loop = (t: number) => {
      try {
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        drawFloor(ctx, world, cam.current, t, sel.current, size.current.w, size.current.h)
      } catch (e) { console.error(e) }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    // Gestos: un dedo arrastra, dos dedos hacen zoom (pellizco) y arrastran.
    const pts = new Map<number, { x: number; y: number }>()
    let moved = false
    let lastDist = 0
    let lastMid = { x: 0, y: 0 }
    const mid = () => {
      const v = [...pts.values()]
      return { x: (v[0].x + v[1].x) / 2, y: (v[0].y + v[1].y) / 2, d: Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) }
    }
    const down = (e: PointerEvent) => {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      cv.setPointerCapture(e.pointerId)
      if (pts.size === 1) moved = false
      if (pts.size === 2) { const m = mid(); lastDist = m.d; lastMid = { x: m.x, y: m.y }; moved = true }
    }
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId)
      if (!p) return
      const r = cv.getBoundingClientRect()
      if (pts.size === 2) {
        p.x = e.clientX
        p.y = e.clientY
        const m = mid()
        if (lastDist > 0) zoomAt(m.x - r.left, m.y - r.top, m.d / lastDist)
        cam.current.ox += m.x - lastMid.x
        cam.current.oy += m.y - lastMid.y
        lastDist = m.d
        lastMid = { x: m.x, y: m.y }
      } else if (pts.size === 1) {
        const dx = e.clientX - p.x
        const dy = e.clientY - p.y
        if (Math.abs(dx) + Math.abs(dy) > 3) moved = true
        cam.current.ox += dx
        cam.current.oy += dy
        p.x = e.clientX
        p.y = e.clientY
      }
    }
    const up = (e: PointerEvent) => {
      const wasOne = pts.size === 1
      pts.delete(e.pointerId)
      if (pts.size < 2) lastDist = 0
      if (wasOne && !moved) {
        const r = cv.getBoundingClientRect()
        const px = e.clientX - r.left
        const py = e.clientY - r.top
        const c = cam.current
        let best: number | null = null
        let bd = 26
        for (const a of world.agents) {
          if (!a.active) continue
          const sx = ((a.x - a.y) * TW) / 2 * c.zoom + c.ox
          const sy = ((a.x + a.y) * TH) / 2 * c.zoom + c.oy - 14 * c.zoom
          const d = Math.hypot(sx - px, sy - py)
          if (d < bd) { bd = d; best = a.id }
        }
        onSelect(best)
      }
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = cv.getBoundingClientRect()
      zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.12 : 1 / 1.12)
    }
    cv.addEventListener('pointerdown', down)
    cv.addEventListener('pointermove', move)
    cv.addEventListener('pointerup', up)
    cv.addEventListener('pointercancel', up)
    cv.addEventListener('wheel', wheel, { passive: false })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      cv.removeEventListener('pointerdown', down)
      cv.removeEventListener('pointermove', move)
      cv.removeEventListener('pointerup', up)
      cv.removeEventListener('pointercancel', up)
      cv.removeEventListener('wheel', wheel)
    }
  }, [onSelect])

  return (
    <>
      <canvas ref={ref} className="floor" />
      <div className="zoombtns">
        <button onClick={() => zoomCenter(1.3)} aria-label="Acercar">+</button>
        <button onClick={() => zoomCenter(1 / 1.3)} aria-label="Alejar">−</button>
        <button onClick={reset} aria-label="Ver todo">⤢</button>
      </div>
    </>
  )
}
