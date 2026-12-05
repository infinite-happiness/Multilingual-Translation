import type { StoredState } from '../../store/useStore'
import { languagesSummary } from '../translation/languages'
import type { ExportSelection } from './format'

// The list of folders, translations and dictionaries that the export and import dialogs show with a checkbox each.

export interface TreeItem {
  id: string
  label: string
  detail?: string
}

export interface TreeFolder {
  name: string
  items: TreeItem[]
  /** Replaces the default text under the folder name, which is the number of its translations. */
  detail?: string
}

export interface TreeData {
  folders: TreeFolder[]
  /** The translations that are not in a folder. */
  loose: TreeItem[]
  dictionaries: TreeItem[]
}

/** What is ticked. The ids of `items` are those of the translations, and the ids of `dictionaries` are their languages. */
export interface TreeSelection {
  folders: Set<string>
  items: Set<string>
  dictionaries: Set<string>
}

/** The state of a checkbox that stands for several things: all of them ticked, some of them, or none. */
export type CheckState = 'all' | 'some' | 'none'

export const selectNone = (): TreeSelection => ({ folders: new Set(), items: new Set(), dictionaries: new Set() })

export const selectAll = (data: TreeData): TreeSelection => ({
  folders: new Set(data.folders.map((folder) => folder.name)),
  items: new Set([...data.folders.flatMap((folder) => folder.items), ...data.loose].map((item) => item.id)),
  dictionaries: new Set(data.dictionaries.map((dictionary) => dictionary.id)),
})

const stateOf = (selected: number, total: number): CheckState => (total > 0 && selected === total ? 'all' : selected > 0 ? 'some' : 'none')

/** A folder is ticked when all its translations are. A folder without translations is ticked on its own. */
export function folderState(folder: TreeFolder, selection: TreeSelection): CheckState {
  if (folder.items.length === 0) return selection.folders.has(folder.name) ? 'all' : 'none'
  return stateOf(folder.items.filter((item) => selection.items.has(item.id)).length, folder.items.length)
}

/** The state of the checkbox for everything. */
export function allState(data: TreeData, selection: TreeSelection): CheckState {
  const states = [...data.folders.map((folder) => folderState(folder, selection)), ...data.loose.map((item) => (selection.items.has(item.id) ? 'all' : 'none')), ...data.dictionaries.map((dictionary) => (selection.dictionaries.has(dictionary.id) ? 'all' : 'none'))]
  return stateOf(states.filter((state) => state === 'all').length, states.length)
}

const withIds = (set: Set<string>, ids: string[], on: boolean) => {
  const next = new Set(set)
  for (const id of ids) {
    if (on) next.add(id)
    else next.delete(id)
  }
  return next
}

/** Ticks everything, unless everything is ticked already, which unticks everything. */
export const toggleAll = (data: TreeData, selection: TreeSelection): TreeSelection => (allState(data, selection) === 'all' ? selectNone() : selectAll(data))

/** Ticks the folder with all its translations, unless it is ticked already, which unticks them all. */
export function toggleFolder(folder: TreeFolder, selection: TreeSelection): TreeSelection {
  const on = folderState(folder, selection) !== 'all'
  return { ...selection, folders: withIds(selection.folders, [folder.name], on), items: withIds(selection.items, folder.items.map((item) => item.id), on) }
}

export const toggleItem = (selection: TreeSelection, id: string): TreeSelection => ({ ...selection, items: withIds(selection.items, [id], !selection.items.has(id)) })

export const toggleDictionary = (selection: TreeSelection, id: string): TreeSelection => ({ ...selection, dictionaries: withIds(selection.dictionaries, [id], !selection.dictionaries.has(id)) })

/** The list to show for what the app has. Translations whose folder the app does not list are shown as not being in a folder. */
export function exportTree(state: Pick<StoredState, 'folders' | 'history' | 'dictionaries'>): TreeData {
  const itemOf = (entry: StoredState['history'][number]): TreeItem => ({
    id: entry.id,
    label: entry.title || entry.language || 'Untitled',
    detail: entry.title && entry.language ? languagesSummary(entry.language, entry.sourceLanguages) : undefined,
  })
  return {
    folders: state.folders.map((name) => ({ name, items: state.history.filter((entry) => entry.folder === name).map(itemOf) })),
    loose: state.history.filter((entry) => !state.folders.includes(entry.folder)).map(itemOf),
    dictionaries: Object.entries(state.dictionaries).map(([language, dictionary]) => ({
      id: language,
      label: language,
      detail: `${Object.keys(dictionary.words).length} words`,
    })),
  }
}

/** What to export for what is ticked. */
export const toExportSelection = (data: TreeData, selection: TreeSelection): ExportSelection => ({
  folders: data.folders.filter((folder) => folderState(folder, selection) === 'all').map((folder) => folder.name),
  translations: [...selection.items],
  dictionaries: [...selection.dictionaries],
})
