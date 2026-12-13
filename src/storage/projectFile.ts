import { createStore, del, get, set, type UseStore } from 'idb-keyval'
import { create } from 'zustand'
import { contentChanged } from '../features/transfer/changes'
import { applyImport } from '../features/transfer/apply'
import { createExport, hasContent, selectEverything, serializeExport } from '../features/transfer/export'
import { datestamp } from '../features/transfer/fileName'
import type { ExportFile } from '../features/transfer/format'
import { planImport, selectAllInFile } from '../features/transfer/plan'
import { chooseFile, downloadText, writeText, type FileTarget } from '../lib/download'
import { useStore } from '../store/useStore'
import { setSaveProblem, useSaveStatus } from './status'

interface ProjectFile {
  /** The name of the file that Save project writes to; null while there is none. */
  fileName: string | null
  /** Whether the content changed since the project was last saved to a file. Only counts while there is content. */
  unsaved: boolean
}

export const useProjectFile = create<ProjectFile>()(() => ({ fileName: null, unsaved: false }))

/** Whether the project has changes that are not in a file, which is when closing the page loses them. */
export function useUnsaved(): boolean {
  const unsaved = useProjectFile((s) => s.unsaved)
  const content = useStore((s) => hasContent(s))
  return unsaved && content
}

// The file and the answer are kept in a database of their own, so they never get between the records of the project and what loads them.
const DATABASE = 'mlt-project'
const OBJECT_STORE = 'file'
const FILE_KEY = 'current'
const UNSAVED_KEY = 'unsaved'

let database: UseStore | undefined
const files = () => (database ??= createStore(DATABASE, OBJECT_STORE))

/** The file that Save project writes to, once the user has chosen one. */
let current: FileTarget | null = null

/** Counts the changes to the content, so that a save can tell whether something changed while the file was being written. */
let changes = 0

// The whole project, which is what is saved.
const projectText = () => {
  const state = useStore.getState()
  return serializeExport(createExport(state, selectEverything(state)))
}

const defaultName = () => `${datestamp()}.json`

function setUnsaved(unsaved: boolean) {
  if (useProjectFile.getState().unsaved === unsaved) return
  useProjectFile.setState({ unsaved })
  // Without the answer a reload counts a project that has content as unsaved, which is the safe way round.
  void set(UNSAVED_KEY, unsaved, files()).catch(() => undefined)
}

// `seen` is the number of changes when the project was turned into text. When more changes came since, the file lacks them.
const reportSaved = (seen: number) => {
  if (useSaveStatus.getState().problem === 'file') setSaveProblem(null)
  if (changes === seen) setUnsaved(false)
}

/**
 * Picks up the file and the unsaved state of the earlier visit, and from then on keeps track of changes: it marks the project
 * as unsaved when its content changes, and makes the browser ask before the page is closed while there is something unsaved.
 * Has to be called once the saved data is loaded, since loading it is not a change.
 */
export async function startProject(): Promise<void> {
  let remembered: boolean | undefined
  try {
    const file = await get<FileTarget>(FILE_KEY, files())
    if (file) {
      current = file
      useProjectFile.setState({ fileName: file.name })
    }
    remembered = await get<boolean>(UNSAVED_KEY, files())
  } catch {
    // Without them the next save asks for a file, and a project with content counts as unsaved.
  }
  useProjectFile.setState({ unsaved: remembered ?? hasContent(useStore.getState()) })

  useStore.subscribe((state, previous) => {
    if (!contentChanged(previous, state)) return
    changes += 1
    setUnsaved(true)
  })

  window.addEventListener('beforeunload', (event) => {
    if (!useProjectFile.getState().unsaved || !hasContent(useStore.getState())) return
    event.preventDefault()
    // Older browsers only ask when this is set.
    event.returnValue = ''
  })
}

/**
 * Lets go of the file that Save project writes to, for a new project, so the next save asks for a file instead of
 * overwriting the file of the project that was emptied.
 */
export async function forgetProjectFile(): Promise<void> {
  current = null
  useProjectFile.setState({ fileName: null })
  try {
    await del(FILE_KEY, files())
  } catch {
    // If the record stays, the file comes back after a reload.
  }
}

async function remember(file: FileTarget) {
  current = file
  useProjectFile.setState({ fileName: file.name })
  try {
    await set(FILE_KEY, file, files())
  } catch {
    // The file then only lasts until the page is closed.
  }
}

/**
 * Replaces the whole project by the content of a project file. The project then counts as saved, since it is what the file holds,
 * and the file is the one that Save project writes to. Without access to the file (`target`), the next save asks for a file.
 */
export async function openProject(content: ExportFile, target?: FileTarget): Promise<void> {
  useStore.getState().newProject()
  const state = useStore.getState()
  const plan = planImport(state, content, selectAllInFile(content))
  useStore.setState(applyImport(state, plan, plan, { position: 'above', moveExisting: true }))
  setUnsaved(false)
  if (target) await remember(target)
  else await forgetProjectFile()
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
  const seen = changes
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
    reportSaved(seen)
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
  const seen = changes
  const text = projectText()
  try {
    if (await mayWrite(file)) {
      await writeText(file, text)
      reportSaved(seen)
      return true
    }
  } catch {
    // The file may have been moved or deleted, so the user chooses one again.
  }
  return saveProjectAs()
}
