import { findTitled } from './titles'
import type { HistoryEntry } from '../../store/useStore'

/** Which texts go into the printed document. */
export type PrintScope = 'translation' | 'folder'

export interface PrintSettings {
  scope: PrintScope
  /** Whether the contents list has a row for the original of each chapter. */
  originals: boolean
  /** Whether the publishing notes are included. */
  notes: boolean
  markdownNotes: boolean
  /** Keys of the contents rows in the chosen order; empty while nothing has been moved. */
  order: string[]
  /** Keys of the contents rows that are left out. */
  excluded: string[]
  /** Keys of the chapters whose sentence comments are left out. */
  uncommented: string[]
}

/** Print settings in a project file, where the chapter keys hold titles instead of ids. */
export type ExportedPrint = PrintSettings

/** One row of the contents list. A chapter row is the translation of a text, and an original row its original. */
export interface PrintRow {
  key: string
  label: string
  kind: 'publishing' | 'notes' | 'contents' | 'chapter' | 'original' | 'glossary'
}

export const PRINT_SCOPES: { scope: PrintScope; label: string }[] = [
  { scope: 'translation', label: 'This translation' },
  { scope: 'folder', label: 'Whole folder' },
]

const CHAPTER = 'chapter:'
const ORIGINAL = 'original:'

export const chapterKey = (id: string): string => CHAPTER + id

export const originalKey = (id: string): string => ORIGINAL + id

export const isPrintScope = (value: unknown): value is PrintScope => PRINT_SCOPES.some(({ scope }) => scope === value)

export const defaultPrint = (): PrintSettings => ({
  scope: 'translation',
  originals: false,
  notes: true,
  markdownNotes: true,
  order: [],
  excluded: [],
  uncommented: [],
})

export const hasNoteChoices = (print: PrintSettings): boolean => !print.notes || !print.markdownNotes

export const hasListChoices = (print: PrintSettings): boolean => print.order.length + print.excluded.length + print.uncommented.length > 0

/** Whether nothing has been chosen yet. */
export const isDefaultPrint = (print: PrintSettings): boolean =>
  print.scope === 'translation' && !print.originals && !hasNoteChoices(print) && !hasListChoices(print)

/**
 * The contents rows of the chapters in the chosen order. A row without a chosen position, such as a new chapter,
 * follows the row that comes before it by default. The original rows are always among them, so they keep their
 * places while the originals are left out. With the originals, the chapter rows name their language too.
 */
export function printRows(print: PrintSettings, chapters: HistoryEntry[]): PrintRow[] {
  const languages = new Map(chapters.flatMap((entry) => entry.sourceLanguages.map(({ name }): [string, string] => [name.toLowerCase(), name])))
  const inLanguage = (title: string, language: string) => (language ? `${title} (${language})` : title)
  const defaults: PrintRow[] = [
    { key: 'publishing', label: 'Publishing data', kind: 'publishing' },
    { key: 'notes', label: 'Publishing notes', kind: 'notes' },
    { key: 'contents', label: 'Table of contents', kind: 'contents' },
    ...chapters.flatMap((entry): PrintRow[] => [
      { key: chapterKey(entry.id), label: print.originals ? inLanguage(entry.title, entry.language) : entry.title, kind: 'chapter' },
      {
        key: originalKey(entry.id),
        label: `Original: ${inLanguage(entry.title, entry.sourceLanguages.map(({ name }) => name).join(', '))}`,
        kind: 'original',
      },
    ]),
    ...[...languages].map(([key, name]): PrintRow => ({ key: `glossary:${key}`, label: `Glossary: ${name}`, kind: 'glossary' })),
  ]
  const rows = print.order.flatMap((key) => defaults.find((row) => row.key === key) ?? [])
  defaults.forEach((row, i) => {
    if (!rows.includes(row)) rows.splice(i === 0 ? 0 : rows.indexOf(defaults[i - 1]) + 1, 0, row)
  })
  return rows
}

// Converts what the chapter and original keys hold; a key that cannot be converted is dropped.
function withChapters(print: PrintSettings, convert: (value: string) => string | undefined): PrintSettings {
  const keys = (list: string[]) =>
    list.flatMap((key) => {
      const prefix = [CHAPTER, ORIGINAL].find((start) => key.startsWith(start))
      if (!prefix) return [key]
      const converted = convert(key.slice(prefix.length))
      return converted === undefined ? [] : [prefix + converted]
    })
  return { ...print, order: keys(print.order), excluded: keys(print.excluded), uncommented: keys(print.uncommented) }
}

export const exportedPrint = (print: PrintSettings, folder: string, history: HistoryEntry[]): ExportedPrint =>
  withChapters(print, (id) => history.find((h) => h.id === id && h.folder === folder)?.title)

export const importedPrint = (print: ExportedPrint, folder: string, history: HistoryEntry[]): PrintSettings =>
  withChapters(print, (title) => findTitled(history, folder, title)?.id)
