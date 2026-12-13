import { useSyncExternalStore } from 'react'
import { useStore } from '../../store/useStore'

// How long each translation has been open since the page was loaded. Like the session counts, it is kept in memory only.

// How often the shown time is brought up to date, which is also the precision it is read with.
const STEP = 10_000

// The time of each translation from the earlier times it was open.
const earlier = new Map<string, number>()
let openId = useStore.getState().draft.id
let openedAt = Date.now()

// Stops the clock of one translation and starts the clock of the other when another translation is opened.
useStore.subscribe((state) => {
  if (state.draft.id === openId) return
  const now = Date.now()
  earlier.set(openId, (earlier.get(openId) ?? 0) + now - openedAt)
  openId = state.draft.id
  openedAt = now
})

function sessionTime(id: string) {
  const time = (earlier.get(id) ?? 0) + (id === openId ? Date.now() - openedAt : 0)
  return Math.floor(time / STEP) * STEP
}

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, STEP)
  return () => clearInterval(timer)
}

/** The milliseconds the translation has been open in this session, updated while shown. */
export const useSessionTime = (id: string) => useSyncExternalStore(subscribe, () => sessionTime(id))
