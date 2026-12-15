import { tickAgents } from './behavior'
import { startSync, sendControl } from './sync'
import { world } from './world'

let started = false

export function boot() {
  if (started) return
  started = true
  setInterval(() => tickAgents(world, 0.05), 50)
  startSync()
}

export const controls = {
  pause: () => sendControl('pause'),
  resume: () => sendControl('resume'),
  rest: () => sendControl('rest'),
  kill: () => sendControl('kill'),
  reset: () => sendControl('reset'),
  limits: (v: Record<string, number>) => sendControl('limits', v),
}
