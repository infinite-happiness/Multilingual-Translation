import type { HistoryEntry, StoredState } from '../../store/useStore'
import { EXPORT_APP, EXPORT_VERSION, type ExportedFolder, type ExportedTranslation, type ExportFile, type ExportSelection } from './format'

// Keeps the content of a translation; its id, which steps are done or open and the focused field stay behind.
const exportedTranslation = ({
  folder,
  title,
  language,
  sourceLanguages,
  useFolderLanguages,
  publishing,
  useFolderPublishing,
  text,
  sentences,
  createdAt,
}: HistoryEntry): ExportedTranslation => ({
  folder,
  title,
  language,
  sourceLanguages,
  useFolderLanguages,
  publishing,
  useFolderPublishing,
  text,
  sentences,
  createdAt,
})

/** The selection that holds everything there is, which is what Save writes. */
export const selectEverything = (state: StoredState): ExportSelection => ({
  folders: state.folders,
  translations: state.history.map((entry) => entry.id),
  dictionaries: Object.keys(state.dictionaries),
})

/** Whether the app has anything that can be exported. */
export const hasContent = (state: Pick<StoredState, 'folders' | 'history' | 'dictionaries'>): boolean =>
  state.folders.length > 0 || state.history.length > 0 || Object.keys(state.dictionaries).length > 0

/** Builds the export of the selected folders, translations and dictionaries. Translations keep their order, newest first. */
export function createExport(state: StoredState, selection: ExportSelection, exportedAt = new Date()): ExportFile {
  const chosen = new Set(selection.translations)
  const translations = state.history.filter((entry) => chosen.has(entry.id))

  // A folder of a chosen translation always comes along, so the translation keeps the settings it shares with its folder.
  const names = new Set([...selection.folders, ...translations.map((entry) => entry.folder)])
  const folders = state.folders
    .filter((name) => names.has(name))
    .map((name): ExportedFolder => ({
      name,
      ...(state.folderLanguages[name] && { languages: state.folderLanguages[name] }),
      ...(state.folderPublishing[name] && { publishing: state.folderPublishing[name] }),
    }))

  const dictionaries = Object.fromEntries(
    selection.dictionaries.filter((language) => language in state.dictionaries).map((language) => [language, state.dictionaries[language]]),
  )

  return {
    app: EXPORT_APP,
    formatVersion: EXPORT_VERSION,
    exportedAt: exportedAt.toISOString(),
    folders,
    translations: translations.map(exportedTranslation),
    dictionaries,
  }
}

/** The text of the file. It is indented, so the file can be read and compared. */
export const serializeExport = (file: ExportFile): string => JSON.stringify(file, null, 2)
