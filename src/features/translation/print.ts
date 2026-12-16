import { findTitled } from './titles'
import type { HistoryEntry } from '../../store/useStore'

/** Which texts go into the printed document. */
export type PrintScope = 'translation' | 'folder' | 'picked'

export interface PrintSettings {
  scope: PrintScope
  /** Ids of the translations that are in the document when the scope is 'picked'. */
  picked: string[]
}

/** Print settings in a project file, which knows translations by their titles and not by ids. */
export interface ExportedPrint {
  scope: PrintScope
  pickedTitles: string[]
}

export const PRINT_SCOPES: { scope: PrintScope; label: string }[] = [
  { scope: 'translation', label: 'This translation' },
  { scope: 'folder', label: 'The whole folder, as chapters' },
  { scope: 'picked', label: 'Picked translations from the folder' },
]

export const isPrintScope = (value: unknown): value is PrintScope => PRINT_SCOPES.some(({ scope }) => scope === value)

export const defaultPrint = (): PrintSettings => ({ scope: 'translation', picked: [] })

/** Whether nothing has been chosen yet. */
export const isDefaultPrint = (print: PrintSettings): boolean => print.scope === 'translation' && print.picked.length === 0

/** The titles of the picked translations that are in the folder. */
export const pickedTitles = (print: PrintSettings, folder: string, history: HistoryEntry[]): string[] =>
  history.filter((h) => h.folder === folder && print.picked.includes(h.id)).map((h) => h.title)

export const exportedPrint = (print: PrintSettings, folder: string, history: HistoryEntry[]): ExportedPrint => ({
  scope: print.scope,
  pickedTitles: pickedTitles(print, folder, history),
})

/** Titles that no translation of the folder has are left out. */
export const importedPrint = (print: ExportedPrint, folder: string, history: HistoryEntry[]): PrintSettings => ({
  scope: print.scope,
  picked: print.pickedTitles.flatMap((title) => findTitled(history, folder, title)?.id ?? []),
})
