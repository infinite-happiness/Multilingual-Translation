import { tsvFileName } from '../transfer/fileName'
import { sheetCell } from '../translation/sheet'
import { displayWord, type Dictionary } from './types'

/** The file name to suggest when a dictionary is saved as a TSV file. */
export const dictionaryFileName = (language: string): string => tsvFileName([language ? `${language} dictionary` : 'dictionary'])

/**
 * Clipboard text for pasting a dictionary into a Google Sheet: a header row, then one row per word (alphabetical) with
 * its language and a group of columns for each translation in priority order, followed by the custom fields.
 */
export function dictionarySheetText(dictionary: Dictionary): string {
  const words = Object.values(dictionary.words).sort((a, b) => displayWord(a).localeCompare(displayWord(b)))
  const groups = Math.max(0, ...words.map((w) => w.translations.length))
  const range = Array.from({ length: groups }, (_, i) => i)

  const header = [
    'Word',
    'Language',
    ...range.flatMap((i) => [`Translation ${i + 1}`, `Example ${i + 1}`]),
    ...dictionary.fields,
  ]
  const rows = words.map((w) => [
    displayWord(w),
    w.language,
    ...range.flatMap((i) => [w.translations[i]?.text ?? '', w.translations[i]?.example ?? '']),
    ...dictionary.fields.map((field) => w.custom[field] ?? ''),
  ])
  return [header, ...rows].map((row) => row.map(sheetCell).join('\t')).join('\n')
}
