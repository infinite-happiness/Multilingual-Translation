import { createStore, entries, promisifyRequest, type UseStore } from 'idb-keyval'
import { useStore } from '../store/useStore'
import { collectPublishingValues } from '../features/translation/publishingValues'
import { allKeys, changedKeys, fromRecords, recordOf } from './records'
import { setSaveProblem, useSaveStatus } from './status'

const DATABASE = 'mlt'
const OBJECT_STORE = 'records'
/** Changes are collected for this long before they are written, so typing does not write on every key press. */
const WRITE_DELAY = 500
/** How long to wait before writing again after a write failed. */
const RETRY_DELAY = 5000

// Writes and deletes the records in one transaction, so the saved data is never half updated.
const writeBatch = (db: UseStore, puts: [string, unknown][], deletes: string[]) =>
  db('readwrite', (store) => {
    for (const [key, value] of puts) store.put(value, key)
    for (const key of deletes) store.delete(key)
    return promisifyRequest(store.transaction)
  })

/**
 * Loads the saved data into the store and from then on saves every change. Resolves when the loading is done, and never
 * rejects: when the storage cannot be used the app runs without saving and the problem is reported through the save status.
 */
export async function startStorage(): Promise<void> {
  let db: UseStore
  let rows: [string, unknown][]
  try {
    db = createStore(DATABASE, OBJECT_STORE)
    rows = (await entries<IDBValidKey, unknown>(db)).filter((row): row is [string, unknown] => typeof row[0] === 'string')
  } catch {
    setSaveProblem('unavailable')
    return
  }

  let loaded: ReturnType<typeof fromRecords>
  try {
    loaded = fromRecords(rows)
  } catch {
    // Nothing is written from here on, so the data that could not be read is not overwritten.
    setSaveProblem('unreadable')
    return
  }
  if (loaded) {
    useStore.setState(loaded.state)
    // The values for the publishing data buttons are not saved, so they are collected from the loaded translations, folders and open draft.
    const { history, folderPublishing, draft } = useStore.getState()
    useStore.setState({ publishingValues: collectPublishingValues([...history.map((entry) => entry.publishing), ...Object.values(folderPublishing), draft.publishing]) })
  }

  // Records that were converted from an older format are written again in the current one.
  keepSaving(db, loaded?.upgraded ? allKeys(useStore.getState()) : [])

  // Asks the browser not to delete the saved data when space runs low; the answer does not change what the app does.
  navigator.storage?.persist?.().catch(() => undefined)
}

// Writes the records that change, in batches.
function keepSaving(db: UseStore, changed: string[]) {
  // The keys of the records that are not written yet.
  const dirty = new Set(changed)
  let timer: number | undefined
  // Writes run one after the other, so an older write can never finish after a newer one.
  let writing: Promise<void> = Promise.resolve()

  function schedule(delay: number) {
    if (timer === undefined) timer = window.setTimeout(flush, delay)
  }

  function flush() {
    window.clearTimeout(timer)
    timer = undefined
    writing = writing.then(async () => {
      if (dirty.size === 0) return
      const keys = [...dirty]
      dirty.clear()
      const state = useStore.getState()
      const puts: [string, unknown][] = []
      const deletes: string[] = []
      for (const key of keys) {
        const record = recordOf(state, key)
        if (record === undefined) deletes.push(key)
        else puts.push([key, record])
      }
      try {
        await writeBatch(db, puts, deletes)
        if (useSaveStatus.getState().problem === 'failed') setSaveProblem(null)
      } catch {
        // The records stay marked as changed, so the next write includes them again.
        for (const key of keys) dirty.add(key)
        setSaveProblem('failed')
        schedule(RETRY_DELAY)
      }
    })
  }

  useStore.subscribe((state, previous) => {
    for (const key of changedKeys(previous, state)) dirty.add(key)
    if (dirty.size > 0) schedule(WRITE_DELAY)
  })

  // Whatever is not written yet is written when the page goes to the background or closes.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush()
  })
  window.addEventListener('pagehide', flush)

  if (dirty.size > 0) schedule(0)
}
