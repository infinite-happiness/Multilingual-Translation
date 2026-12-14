import { useSyncExternalStore } from 'react'
import { useStore } from '../../store/useStore'
import { sessionCounts } from './session'

// How long each translation has been worked on since the page was loaded. The clock of the open translation starts with the first
// translation work on it and stops when another translation is opened. Like the session counts, it is kept in memory only.

// How often the shown time is brought up to date, which is also the precision it is read with.
const STEP = 10_000

// The time of each translation from the earlier times its clock ran.
const earlier = new Map<string, number>()
// The sentences of each translation that were translated while its clock was not running, which the rate leaves out. A translation
// is in the map once its clock has been started.
const untimed = new Map<string, number>()
// The number of translated sentences of each translation when its clock was last stopped.
const countAtStop = new Map<string, number>()
let openId = useStore.getState().draft.id
// When the clock of the open translation was started, or null while it is not running.
let startedAt: number | null = null
// Told when a clock is started or restarted, so what is shown of it does not wait for the next timed update.
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

useStore.subscribe((state, previous) => {
  if (state.draft.id === openId) return
  if (startedAt !== null) {
    earlier.set(openId, (earlier.get(openId) ?? 0) + Date.now() - startedAt)
    countAtStop.set(openId, sessionCounts(previous.draft.sentences).translatedSentences)
    startedAt = null
  }
  openId = state.draft.id
})

/**
 * Starts the clock of the open translation if it is not running. It has to be called before the work that starts it changes a
 * sentence, so that a sentence completed by that work counts towards the rate.
 */
export function startSession() {
  if (startedAt !== null) return
  const { translatedSentences } = sessionCounts(useStore.getState().draft.sentences)
  untimed.set(openId, (untimed.get(openId) ?? 0) + translatedSentences - (countAtStop.get(openId) ?? 0))
  startedAt = Date.now()
  notify()
}

/**
 * Sets the clock of the open translation back to zero and stops it, as if it had never been started. The sentences translated
 * before it is started again are left out of the rate.
 */
export function restartSession() {
  earlier.delete(openId)
  untimed.delete(openId)
  countAtStop.delete(openId)
  startedAt = null
  notify()
}

/** How many of the translated sentences of a translation were translated while its clock ran. */
export function timedSentences(id: string, translatedSentences: number) {
  const left = untimed.get(id)
  if (left === undefined) return 0
  const running = id === openId && startedAt !== null
  return (running ? translatedSentences : (countAtStop.get(id) ?? 0)) - left
}

function sessionTime(id: string) {
  const running = id === openId && startedAt !== null ? Date.now() - startedAt : 0
  return Math.floor(((earlier.get(id) ?? 0) + running) / STEP) * STEP
}

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  const timer = setInterval(onChange, STEP)
  return () => {
    listeners.delete(onChange)
    clearInterval(timer)
  }
}

/** The milliseconds the clock of a translation has run in this session, updated while shown. */
export const useSessionTime = (id: string) => useSyncExternalStore(subscribe, () => sessionTime(id))

/** Whether the clock of a translation has been started. */
export const useSessionStarted = (id: string) => useSyncExternalStore(subscribe, () => untimed.has(id))
