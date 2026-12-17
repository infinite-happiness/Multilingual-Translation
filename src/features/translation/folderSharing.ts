import type { FolderLanguages, HistoryEntry, SourceLanguage, StoredState } from '../../store/useStore'
import { emptyPublishing, PUBLISHING_FIELDS, type Publishing } from './publishing'
import { defaultPrint, hasListChoices, hasMarginChoices, hasNoteChoices, hasPaperChoices, MARGIN_FIELDS, PAPER_SIZES, printRows, type PrintSettings } from './print'

/** A translation that has a value in a conflict. `own` is the translation being edited, whose value is the one typed and not saved yet. */
export interface Holder {
  id: string
  title: string
  own: boolean
}

/** A field that has different values in the translations of a folder, with the translations that have each of them. */
export interface Conflict {
  label: string
  values: { value: string; holders: Holder[] }[]
}

/** The translation being edited, and the folder whose other translations it is compared with. */
interface Own {
  id: string
  title: string
  folder: string
}

type OwnLanguages = Own & { language: string; sourceLanguages: SourceLanguage[] }
type OwnPublishing = Own & { publishing: Publishing }
type OwnPrint = Own & { print: PrintSettings }

const LANGUAGE_LABELS = ['Target language', 'Source languages']

const handling = ({ translate, transliterate }: SourceLanguage) => (translate ? 'translate' : transliterate ? 'transliterate' : "don't translate")

// The text of each language field that is compared. An empty text means that the field is empty.
const languageTexts = (language: string, sourceLanguages: SourceLanguage[]): string[] => [
  language.trim(),
  sourceLanguages.map((source) => `${source.name} (${handling(source)})`).join(', '),
]

// The text of each publishing field that is compared, in the order of PUBLISHING_FIELDS. The source text URL is not shared, so it is left out.
const publishingTexts = (publishing: Publishing): string[] => PUBLISHING_FIELDS.map(({ key }) => publishing[key].trim())

// The text of each print field that is compared. A setting that still has its default counts as empty.
const printTexts = (chapters: HistoryEntry[], print: PrintSettings): string[] => [
  print.scope === 'folder' ? 'Whole folder' : '',
  print.originals ? 'Included' : '',
  hasNoteChoices(print) ? `${print.notes ? 'Included' : 'Left out'}${print.markdownNotes ? ', converted from Markdown' : ''}` : '',
  hasListChoices(print)
    ? printRows(print, chapters)
        .filter((row) => print.originals || row.kind !== 'original')
        .map((row) => `${print.excluded.includes(row.key) ? '☐' : '☑'} ${row.label}${print.uncommented.includes(row.key) ? ' (without comments)' : ''}`)
        .join(', ')
    : '',
  hasPaperChoices(print) ? `${PAPER_SIZES.find(({ id }) => id === print.paper)?.label}, ${print.width} × ${print.height} mm` : '',
  hasMarginChoices(print) ? MARGIN_FIELDS.map(({ key, label }) => `${label} ${print.margins[key]} mm`).join(', ') : '',
]

// The other translations of the folder of `own`.
const othersOf = (history: HistoryEntry[], own: Own): HistoryEntry[] => history.filter((h) => h.folder === own.folder && h.id !== own.id)

/**
 * The fields in which two translations have a value and the values differ. A field that is empty never conflicts, since filling
 * it in overwrites nothing.
 */
function conflictsOf(labels: string[], translations: { holder: Holder; texts: string[] }[]): Conflict[] {
  return labels.flatMap((label, i) => {
    const groups = new Map<string, Holder[]>()
    for (const { holder, texts } of translations) {
      if (texts[i]) groups.set(texts[i], [...(groups.get(texts[i]) ?? []), holder])
    }
    return groups.size > 1 ? [{ label, values: [...groups].map(([value, holders]) => ({ value, holders })) }] : []
  })
}

const holderOf = (entry: HistoryEntry): Holder => ({ id: entry.id, title: entry.title || entry.language, own: false })

/** What stops the languages of a translation from being shared with the other translations of its folder; empty when they can be shared. */
export function languageConflicts(history: HistoryEntry[], own: OwnLanguages): Conflict[] {
  if (!own.folder) return []
  return conflictsOf(LANGUAGE_LABELS, [
    { holder: { id: own.id, title: own.title, own: true }, texts: languageTexts(own.language, own.sourceLanguages) },
    ...othersOf(history, own).map((h) => ({ holder: holderOf(h), texts: languageTexts(h.language, h.sourceLanguages) })),
  ])
}

/** What stops the publishing data of a translation from being shared with the other translations of its folder; empty when it can be shared. */
export function publishingConflicts(history: HistoryEntry[], own: OwnPublishing): Conflict[] {
  if (!own.folder) return []
  return conflictsOf(
    PUBLISHING_FIELDS.map((field) => field.label),
    [
      { holder: { id: own.id, title: own.title, own: true }, texts: publishingTexts(own.publishing) },
      ...othersOf(history, own).map((h) => ({ holder: holderOf(h), texts: publishingTexts(h.publishing) })),
    ],
  )
}

/** The languages the folder gets when the translations agree: the value that each field has, so empty fields are filled in and nothing is overwritten. */
export function mergedLanguages(history: HistoryEntry[], own: OwnLanguages): FolderLanguages {
  const all = [{ language: own.language, sourceLanguages: own.sourceLanguages }, ...othersOf(history, own)]
  return {
    language: all.map((languages) => languages.language.trim()).find(Boolean) ?? '',
    sourceLanguages: all.find((languages) => languages.sourceLanguages.length > 0)?.sourceLanguages ?? [],
  }
}

/** The publishing data the folder gets when the translations agree, in the same way as mergedLanguages. */
export function mergedPublishing(history: HistoryEntry[], own: OwnPublishing): Publishing {
  const all = [own.publishing, ...othersOf(history, own).map((h) => h.publishing)]
  const merged = emptyPublishing()
  for (const { key } of PUBLISHING_FIELDS) merged[key] = all.map((publishing) => publishing[key]).find((value) => value.trim()) ?? ''
  return merged
}

/** What stops the print settings of a translation from being shared with the other translations of its folder; empty when they can be shared. */
export function printConflicts(history: HistoryEntry[], own: OwnPrint): Conflict[] {
  if (!own.folder) return []
  const chapters = history.filter((h) => h.folder === own.folder)
  return conflictsOf(
    ['Texts', 'Originals', 'Publishing notes', 'Contents list', 'Paper size', 'Margins'],
    [
      { holder: { id: own.id, title: own.title, own: true }, texts: printTexts(chapters, own.print) },
      ...othersOf(history, own).map((h) => ({ holder: holderOf(h), texts: printTexts(chapters, h.print) })),
    ],
  )
}

/** The print settings the folder gets when the translations agree, in the same way as mergedLanguages. */
export function mergedPrint(history: HistoryEntry[], own: OwnPrint): PrintSettings {
  const all = [own.print, ...othersOf(history, own).map((h) => h.print)]
  // Each group of fields comes from the first translation that has made a choice in it.
  const first = (chosen: (print: PrintSettings) => boolean) => all.find(chosen) ?? defaultPrint()
  const { scope } = first((print) => print.scope !== 'translation')
  const { originals } = first((print) => print.originals)
  const { notes, markdownNotes } = first(hasNoteChoices)
  const { order, excluded, uncommented } = first(hasListChoices)
  const { paper, width, height } = first(hasPaperChoices)
  const { margins } = first(hasMarginChoices)
  return { scope, originals, notes, markdownNotes, order, excluded, uncommented, paper, width, height, margins }
}

type Sharing = Pick<StoredState, 'folderLanguages' | 'folderPublishing' | 'folderPrint' | 'history' | 'draft'>

// The folders where the shared data and the translations disagree: a folder has shared data exactly when every translation in it
// uses it. Translations without a folder (the folder '') never use any.
function inconsistentFolders(history: HistoryEntry[], shared: Record<string, unknown>, uses: 'useFolderLanguages' | 'useFolderPublishing' | 'useFolderPrint'): Set<string> {
  const folders = new Set([...Object.keys(shared), ...history.map((h) => h.folder)])
  return new Set(
    [...folders].filter((folder) => {
      const members = history.filter((h) => h.folder === folder)
      const using = members.filter((h) => h[uses]).length
      return folder in shared ? using !== members.length : using !== 0
    }),
  )
}

/**
 * Unticks the folders where only some of the translations use the shared languages, publishing data or print settings, and the folders whose
 * shared data nothing uses. Every translation keeps the values it has, and the shared data of those folders is removed. Anything that
 * does not change stays the very same object, so it is not counted as changed.
 */
export function unshareIncompleteFolders(state: Sharing): Sharing {
  const languages = inconsistentFolders(state.history, state.folderLanguages, 'useFolderLanguages')
  const publishing = inconsistentFolders(state.history, state.folderPublishing, 'useFolderPublishing')
  const print = inconsistentFolders(state.history, state.folderPrint, 'useFolderPrint')
  if (languages.size === 0 && publishing.size === 0 && print.size === 0) {
    return { folderLanguages: state.folderLanguages, folderPublishing: state.folderPublishing, folderPrint: state.folderPrint, history: state.history, draft: state.draft }
  }

  const without = <T>(byFolder: Record<string, T>, folders: Set<string>): Record<string, T> =>
    folders.size === 0 ? byFolder : Object.fromEntries(Object.entries(byFolder).filter(([folder]) => !folders.has(folder)))
  const unticked = <T extends { folder: string; useFolderLanguages: boolean; useFolderPublishing: boolean; useFolderPrint: boolean }>(item: T): T => {
    const unticksLanguages = item.useFolderLanguages && languages.has(item.folder)
    const unticksPublishing = item.useFolderPublishing && publishing.has(item.folder)
    const unticksPrint = item.useFolderPrint && print.has(item.folder)
    if (!unticksLanguages && !unticksPublishing && !unticksPrint) return item
    return {
      ...item,
      useFolderLanguages: item.useFolderLanguages && !unticksLanguages,
      useFolderPublishing: item.useFolderPublishing && !unticksPublishing,
      useFolderPrint: item.useFolderPrint && !unticksPrint,
    }
  }
  return {
    folderLanguages: without(state.folderLanguages, languages),
    folderPublishing: without(state.folderPublishing, publishing),
    folderPrint: without(state.folderPrint, print),
    history: state.history.map(unticked),
    draft: unticked(state.draft),
  }
}
