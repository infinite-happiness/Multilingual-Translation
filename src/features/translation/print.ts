import { findTitled } from './titles'
import type { HistoryEntry } from '../../store/useStore'

/** Which texts go into the printed document. */
export type PrintScope = 'translation' | 'folder'

export type PaperId = 'a4' | 'a5' | 'b5' | 'letter' | 'legal' | 'trade' | 'digest' | 'custom'

/** Page margins in millimetres. The inside margin is the one at the binding. */
export interface Margins {
  top: number
  bottom: number
  inside: number
  outside: number
}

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
  paper: PaperId
  /** The page width in millimetres. */
  width: number
  /** The page height in millimetres. */
  height: number
  margins: Margins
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

/** The paper sizes to choose from, in millimetres. A custom size keeps the width and height that are filled in. */
export const PAPER_SIZES: { id: PaperId; label: string; size?: { width: number; height: number } }[] = [
  { id: 'a4', label: 'A4', size: { width: 210, height: 297 } },
  { id: 'a5', label: 'A5', size: { width: 148, height: 210 } },
  { id: 'b5', label: 'B5', size: { width: 176, height: 250 } },
  { id: 'letter', label: 'US Letter (8.5 × 11 in)', size: { width: 216, height: 279 } },
  { id: 'legal', label: 'US Legal (8.5 × 14 in)', size: { width: 216, height: 356 } },
  { id: 'trade', label: 'US Trade book (6 × 9 in)', size: { width: 152, height: 229 } },
  { id: 'digest', label: 'US Digest (5.5 × 8.5 in)', size: { width: 140, height: 216 } },
  { id: 'custom', label: 'Custom' },
]

export const MARGIN_FIELDS: { key: keyof Margins; label: string }[] = [
  { key: 'top', label: 'Top' },
  { key: 'bottom', label: 'Bottom' },
  { key: 'inside', label: 'Inside' },
  { key: 'outside', label: 'Outside' },
]

export const isPaperId = (value: unknown): value is PaperId => PAPER_SIZES.some(({ id }) => id === value)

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
  paper: 'a5',
  width: 148,
  height: 210,
  margins: { top: 20, bottom: 20, inside: 20, outside: 15 },
})

export const hasNoteChoices = (print: PrintSettings): boolean => !print.notes || !print.markdownNotes

export const hasListChoices = (print: PrintSettings): boolean => print.order.length + print.excluded.length + print.uncommented.length > 0

export const hasPaperChoices = (print: PrintSettings): boolean => {
  const { paper, width, height } = defaultPrint()
  return print.paper !== paper || print.width !== width || print.height !== height
}

export const hasMarginChoices = (print: PrintSettings): boolean => {
  const { margins } = defaultPrint()
  return MARGIN_FIELDS.some(({ key }) => print.margins[key] !== margins[key])
}

/** Whether nothing has been chosen yet. */
export const isDefaultPrint = (print: PrintSettings): boolean =>
  print.scope === 'translation' &&
  !print.originals &&
  !hasNoteChoices(print) &&
  !hasListChoices(print) &&
  !hasPaperChoices(print) &&
  !hasMarginChoices(print)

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
