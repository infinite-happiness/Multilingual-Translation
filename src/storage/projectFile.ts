import { createStore, get, set, type UseStore } from 'idb-keyval'
import { create } from 'zustand'
import { createExport, selectEverything, serializeExport } from '../features/transfer/export'
import { datestamp } from '../features/transfer/fileName'
import { chooseFile, downloadText, writeText, type FileTarget } from '../lib/download'
import { useStore } from '../store/useStore'
import { setSaveProblem, useSaveStatus } from './status'

interface ProjectFile {
  /** The name of the file that Save project writes to; null while there is none. */
  fileName: string | null
}

export const useProjectFile = create<ProjectFile>()(() => ({ fileName: null }))

// The file is kept in a database of its own, so it never gets between the records of the project and what loads them.
const DATABASE = 'mlt-project'
const OBJECT_STORE = 'file'
const KEY = 'current'

let database: UseStore | undefined
const files = () => (database ??= createStore(DATABASE, OBJECT_STORE))

/** The file that Save project writes to, once the user has chosen one. */
let current: FileTarget | null = null

// The whole project, which is what is saved.
const projectText = () => {
  const state = useStore.getState()
  return serializeExport(createExport(state, selectEverything(state)))
}

const defaultName = () => `${datestamp()}.json`

const reportSaved = () => {
  if (useSaveStatus.getState().problem === 'file') setSaveProblem(null)
}

/** Picks up the file of an earlier visit, so that Save project goes on writing to it. */
export async function restoreProjectFile(): Promise<void> {
  try {
    const file = await get<FileTarget>(KEY, files())
    if (file) {
      current = file
      useProjectFile.setState({ fileName: file.name })
    }
  } catch {
    // Without the file the next save asks for one.
  }
}

async function remember(file: FileTarget) {
  current = file
  useProjectFile.setState({ fileName: file.name })
  try {
    await set(KEY, file, files())
  } catch {
    // The file then only lasts until the page is closed.
  }
}

// A file that was chosen in an earlier visit needs permission again, which the browser asks the user for.
async function mayWrite(file: FileTarget): Promise<boolean> {
  try {
    if ((await file.queryPermission?.({ mode: 'readwrite' })) === 'granted') return true
    return (await file.requestPermission?.({ mode: 'readwrite' })) === 'granted'
  } catch {
    return false
  }
}

/**
 * Saves the whole project to a file the user chooses, and from then on Save project writes to that file. Where the browser
 * cannot give access to a chosen file, the project is downloaded. Resolves to false when the user closed the file dialog or the
 * project could not be saved, in which case the reason is shown on the page. Has to be called while handling a click.
 */
export async function saveProjectAs(): Promise<boolean> {
  const text = projectText()
  try {
    const file = await chooseFile(defaultName())
    if (file === null) return false
    if (file) {
      await writeText(file, text)
      await remember(file)
    } else {
      await downloadText(defaultName(), text)
    }
    reportSaved()
    return true
  } catch {
    setSaveProblem('file')
    return false
  }
}

/**
 * Saves the whole project to the file that was chosen before. Without such a file, or when it cannot be written, the user
 * chooses one, as with Save project as. Has to be called while handling a click.
 */
export async function saveProject(): Promise<boolean> {
  const file = current
  if (!file) return saveProjectAs()
  const text = projectText()
  try {
    if (await mayWrite(file)) {
      await writeText(file, text)
      reportSaved()
      return true
    }
  } catch {
    // The file may have been moved or deleted, so the user chooses one again.
  }
  return saveProjectAs()
}
