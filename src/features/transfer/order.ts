import type { HistoryEntry, StoredState } from '../../store/useStore'
import type { ImportPlan, NewTranslationPlan } from './plan'

// The order of the folders and translations after an import.

export interface ImportOrder {
  /** Where the imported items go in their list. */
  position: 'above' | 'below'
  /** Whether the items the app has already and the file holds too take the order of the file. */
  moveExisting: boolean
}

type Listed = Pick<HistoryEntry, 'id' | 'folder'>

interface Lists<T extends Listed> {
  folders: string[]
  translations: T[]
}

interface FileItem {
  key: string
  /** Whether the app had the item before the import. */
  exists: boolean
}

// Puts the items of the file together, in the order of the file, above or below the other items.
const arrange = (keys: string[], fromFile: FileItem[], { position, moveExisting }: ImportOrder): string[] => {
  const block = new Set(fromFile.filter((item) => moveExisting || !item.exists).map((item) => item.key))
  const placed = [...block].filter((key) => keys.includes(key))
  const others = keys.filter((key) => !block.has(key))
  return position === 'above' ? [...placed, ...others] : [...others, ...placed]
}

/**
 * Orders lists that hold both what the app had and what the import adds. `file` is the plan of everything in the file,
 * and `newIds` holds the id of each added translation by its position in the file.
 */
export function orderImport<T extends Listed>(lists: Lists<T>, file: ImportPlan, newIds: Map<number, string>, order: ImportOrder): Lists<T> {
  const folders = arrange(lists.folders, file.folders.map((folder) => ({ key: folder.name, exists: folder.exists })), order)
  const items = file.translations.flatMap((item): FileItem[] => {
    if (item.kind === 'merge') return [{ key: item.existingId, exists: true }]
    const id = newIds.get(item.index)
    return id ? [{ key: id, exists: false }] : []
  })
  const byId = new Map(lists.translations.map((translation): [string, T] => [translation.id, translation]))
  const translations = arrange([...byId.keys()], items, order).map((id) => byId.get(id) as T)
  return { folders, translations }
}

// The order as the sidebar shows it: how translations of different folders are ordered among each other does not show.
const shown = ({ folders, translations }: Lists<Listed>): string =>
  JSON.stringify([folders, [...translations].sort((a, b) => a.folder.localeCompare(b.folder)).map((translation) => translation.id)])

/** Which of the order choices make a difference for an import, and whether the chosen one reorders what the app has. */
export function orderEffects(state: Pick<StoredState, 'folders' | 'history'>, plan: ImportPlan, file: ImportPlan, order: ImportOrder) {
  const added = plan.translations.filter((item): item is NewTranslationPlan => item.kind === 'new')
  // The added translations have no id yet, so their position in the file stands in for it.
  const newIds = new Map(added.map((item): [number, string] => [item.index, `new:${item.index}`]))
  const lists = {
    folders: [...plan.folders.filter((folder) => !folder.exists).map((folder) => folder.name), ...state.folders],
    translations: [...added.map((item) => ({ id: `new:${item.index}`, folder: item.folder })), ...state.history.map(({ id, folder }) => ({ id, folder }))],
  }
  const result = (position: ImportOrder['position'], moveExisting: boolean) => orderImport(lists, file, newIds, { position, moveExisting })
  const differ = (a: Lists<Listed>, b: Lists<Listed>) => shown(a) !== shown(b)

  const chosen = result(order.position, order.moveExisting)
  const existingIds = new Set(state.history.map((entry) => entry.id))
  const existing = {
    folders: chosen.folders.filter((folder) => state.folders.includes(folder)),
    translations: chosen.translations.filter((translation) => existingIds.has(translation.id)),
  }

  return {
    positionMatters: [true, false].some((moveExisting) => differ(result('above', moveExisting), result('below', moveExisting))),
    moveExistingMatters: (['above', 'below'] as const).some((position) => differ(result(position, true), result(position, false))),
    reorders: differ(existing, { folders: state.folders, translations: state.history }),
  }
}
