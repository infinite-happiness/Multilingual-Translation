import type { Dictionary } from '../dictionary/types'
import type { ExportedPrint } from '../translation/print'
import type { Publishing } from '../translation/publishing'
import type { FolderLanguages, SentenceItem, SourceLanguage } from '../../store/useStore'

/** Marks the files this app writes. */
export const EXPORT_APP = 'mlt'

/** The version of the file format. It is raised when the format changes in a way that older versions of the app cannot read. */
export const EXPORT_VERSION = 2

/** A folder with the settings its translations can share. */
export interface ExportedFolder {
  name: string
  languages?: FolderLanguages
  publishing?: Publishing
  /** Only there when the folder shares print settings. */
  print?: ExportedPrint
}

/**
 * A translation as it is exported. A translation is identified by its folder and title, so it has no id of its own,
 * and which steps are done or open is left out, since that is not part of the content.
 */
export interface ExportedTranslation {
  /** An empty string means the translation is not in a folder. */
  folder: string
  title: string
  language: string
  sourceLanguages: SourceLanguage[]
  useFolderLanguages: boolean
  publishing: Publishing
  useFolderPublishing: boolean
  /** Left out while nothing has been chosen. */
  print?: ExportedPrint
  useFolderPrint?: boolean
  text: string
  sentences: SentenceItem[]
  createdAt: number
}

export interface ExportFile {
  app: typeof EXPORT_APP
  formatVersion: number
  /** When the file was made, as an ISO 8601 date and time. */
  exportedAt: string
  folders: ExportedFolder[]
  translations: ExportedTranslation[]
  /** Dictionaries by language. */
  dictionaries: Record<string, Dictionary>
}

/** What goes into an export. */
export interface ExportSelection {
  /** Names of the folders to export with the settings they share. A folder is also exported when one of its translations is. */
  folders: string[]
  /** Ids of the translations to export. */
  translations: string[]
  /** Languages of the dictionaries to export. */
  dictionaries: string[]
}
