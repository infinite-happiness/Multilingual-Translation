import type { HistoryEntry, StoredState } from '../../store/useStore'

// The parts of a translation that are saved in a file. Which steps are done or open, and the focused field, are not part of it.
const sameContent = (a: HistoryEntry, b: HistoryEntry) =>
  a.title === b.title &&
  a.folder === b.folder &&
  a.language === b.language &&
  a.sourceLanguages === b.sourceLanguages &&
  a.useFolderLanguages === b.useFolderLanguages &&
  a.publishing === b.publishing &&
  a.useFolderPublishing === b.useFolderPublishing &&
  a.print === b.print &&
  a.useFolderPrint === b.useFolderPrint &&
  a.text === b.text &&
  a.sentences === b.sentences &&
  a.createdAt === b.createdAt

/**
 * Whether what a project file holds differs between two states: the translations, folders and dictionaries. Changes of
 * the theme, of which folders are open in the sidebar and of how far the steps of a translation are do not count.
 * The state is only ever replaced by new objects and never changed in place, so objects that are the same object did not change.
 */
export function contentChanged(prev: StoredState, next: StoredState): boolean {
  if (prev.folders !== next.folders || prev.folderLanguages !== next.folderLanguages || prev.folderPublishing !== next.folderPublishing || prev.folderPrint !== next.folderPrint || prev.dictionaries !== next.dictionaries) return true
  if (prev.history === next.history) return false
  if (prev.history.length !== next.history.length) return true
  // A project file keeps the order of the translations, so a change of the order counts.
  if (prev.history.some((entry, i) => entry.id !== next.history[i].id)) return true
  const before = new Map(prev.history.map((entry): [string, HistoryEntry] => [entry.id, entry]))
  return next.history.some((entry) => {
    const old = before.get(entry.id)
    return !old || !sameContent(old, entry)
  })
}
