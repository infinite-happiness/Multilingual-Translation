import { folderState, type TreeData, type TreeSelection } from './selection'

/** A part of a file name is cut to this many characters, so that a long title or folder name cannot make the file name too long. */
const MAX_PART = 60

// Letters that are not an accent on a letter, so removing marks does not turn them into plain ones.
const PLAIN_LETTERS: Record<string, string> = { ß: 'ss', æ: 'ae', Æ: 'AE', œ: 'oe', Œ: 'OE', ø: 'o', Ø: 'O', đ: 'd', Đ: 'D', ł: 'l', Ł: 'L', ð: 'd', Ð: 'D', þ: 'th', Þ: 'Th' }

/** The date as YYYY-MM-DD in the time zone of the user. */
export function datestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/**
 * Makes a title or folder name usable as a part of a file name: accents on Latin letters are removed, spaces become
 * hyphens and characters that file names cannot have become hyphens too. Letters of other scripts stay as they are.
 */
export function fileNamePart(text: string): string {
  const plain = text
    .normalize('NFD')
    // The marks of other scripts are part of their letters, so only the marks on Latin letters go.
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .replace(/[ßæÆœŒøØđĐłŁðÐþÞ]/g, (letter) => PLAIN_LETTERS[letter])
    .normalize('NFC')
    .replace(/[\\/:*?"<>|\p{Cc}]/gu, '-')
    .replace(/\s+/g, '-')
    .replace(/-{2,}/g, '-')
  // A file name cannot end with a dot on Windows, and hyphens at the edges look untidy.
  return [...plain].slice(0, MAX_PART).join('').replace(/^[-.]+|[-.]+$/g, '')
}

const fileName = (parts: string[], day: string, extension = '.json') => `${[...parts.map(fileNamePart).filter(Boolean), day].join('_')}${extension}`

/** The file name to suggest for a TSV file: the given parts, then the date after an underscore, as for exports. */
export const tsvFileName = (parts: string[], date = new Date()): string => fileName(parts, datestamp(date), '.tsv')

/**
 * The file name to suggest for an export. A single translation is named after its title, with the name of its folder in
 * front when it is in one, and a single whole folder after the folder and FULL. In both cases the dictionaries that are ticked
 * do not matter. Anything else is named by the date alone. The date is always last, after an underscore.
 */
export function exportFileName(data: TreeData, selection: TreeSelection, date = new Date()): string {
  const day = datestamp(date)
  const chosen = [
    ...data.folders.flatMap((folder) => folder.items.filter((item) => selection.items.has(item.id)).map((item) => ({ folder: folder.name, title: item.label }))),
    ...data.loose.filter((item) => selection.items.has(item.id)).map((item) => ({ folder: '', title: item.label })),
  ]
  if (chosen.length === 1) return fileName([chosen[0].folder, chosen[0].title], day)

  const wholeFolders = data.folders.filter((folder) => folderState(folder, selection) === 'all')
  if (wholeFolders.length === 1 && chosen.every((item) => item.folder === wholeFolders[0].name)) return fileName([wholeFolders[0].name, 'FULL'], day)

  return fileName([], day)
}
