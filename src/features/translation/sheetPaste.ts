import { parseTsvRows } from '../../lib/tsv'
import type { SentenceItem } from '../../store/useStore'
import { COMPLETED } from './sheet'

const TRUE_VALUES = [COMPLETED, 'true', 'yes', 'y', '1', 'x', '✓']
const isCompleted = (cell: string) => TRUE_VALUES.includes(cell.trim().toLowerCase())

export interface SheetPaste {
  /** The sentences from the first column with the translation, comment and completion from the optional second to fourth columns. */
  sentences: SentenceItem[]
  /** How many columns hold data. */
  columns: number
}

/**
 * Reads a list pasted from a Google Sheet: the first column holds the sentences, an optional second column their
 * translations, an optional third column their comments, an optional fourth column that says "completed" for finished sentences, and an empty row ends a paragraph.
 */
export function parseSheetPaste(text: string): SheetPaste {
  const rows = parseTsvRows(text)
  const columns = Math.max(0, ...rows.map((row) => row.reduce((last, cell, i) => (cell.trim() ? i + 1 : last), 0)))

  const sentences: SentenceItem[] = []
  for (const row of rows) {
    const original = (row[0] ?? '').trim()
    if (!original) {
      // An empty row ends the paragraph of the sentence above it.
      if (sentences.length > 0) sentences[sentences.length - 1].paragraphEnd = true
      continue
    }
    const translation = (row[1] ?? '').trim()
    const comment = (row[2] ?? '').trim()
    // A sentence can only be completed when it has a translation.
    const completed = !!translation && isCompleted(row[3] ?? '')
    sentences.push({ original, translation, completed, paragraphEnd: false, ...(comment && { comment }) })
  }
  if (sentences.length > 0) sentences[sentences.length - 1].paragraphEnd = true
  return { sentences, columns }
}
