import { draftOf, type HistoryEntry, type SentenceItem, type Store, type StoredState } from '../../store/useStore'
import { sameLanguage } from '../translation/languages'
import { forFolder, fromFolder, type Publishing } from '../translation/publishing'
import { defaultPrint, importedPrint } from '../translation/print'
import { unshareIncompleteFolders } from '../translation/folderSharing'
import { addPublishingValues } from '../translation/publishingValues'
import { toParagraphs } from '../translation/sentences'
import { nextStep, type StepKey } from '../translation/steps'
import type { ImportPlan, MergeTranslationPlan, NewTranslationPlan, SentencePlan } from './plan'
import { mergeDictionary } from './dictionaryMerge'
import { orderImport, type ImportOrder } from './order'
import { takesAnything } from './review'

/** The parts of the state that an import changes. */
export type ImportResult = Pick<StoredState, 'folders' | 'openFolders' | 'folderLanguages' | 'folderPublishing' | 'folderPrint' | 'languages' | 'dictionaries' | 'history' | 'draft'> &
  Pick<Store, 'publishingValues'>

// An imported translation has its text and sentences in place, so those steps count as done and the next step opens.
const IMPORTED_DONE: StepKey[] = ['intro', 'folder', 'title', 'language', 'text', 'sentences']

// The sentence a choice results in. Only the translation, comment and completion come from the file; the original text
// and the paragraph structure stay those of the app.
const chosen = ({ mine, imported, choice }: Extract<SentencePlan, { kind: 'differs' }>): SentenceItem =>
  choice === 'imported'
    ? { original: mine.original, translation: imported.translation, completed: imported.completed, paragraphEnd: mine.paragraphEnd, ...(imported.comment && { comment: imported.comment }) }
    : mine

const mergedSentences = (plan: SentencePlan[]): SentenceItem[] =>
  plan.flatMap((item) => {
    if (item.kind === 'keep') return [item.sentence]
    if (item.kind === 'differs') return [chosen(item)]
    return item.take ? [item.sentence] : []
  })

// The original text of a list of sentences: the sentences of a paragraph on separate lines, and an empty line between paragraphs.
const textOf = (sentences: SentenceItem[]) =>
  toParagraphs(sentences)
    .map((paragraph) => paragraph.map((sentence) => sentence.original).join('\n'))
    .join('\n\n')

function mergeInto(entry: HistoryEntry, plan: MergeTranslationPlan): HistoryEntry {
  // A translation that takes nothing from the file stays the very same entry, so it is not counted as changed.
  const takesSomething =
    plan.language?.choice === 'imported' ||
    plan.sourceLanguages?.choice === 'imported' ||
    plan.publishing?.choice === 'imported' ||
    plan.sentences.some((item) => (item.kind === 'differs' && item.choice === 'imported') || (item.kind === 'add' && item.take))
  if (!takesSomething) return entry

  const sentences = mergedSentences(plan.sentences)
  // The text is only rebuilt when sentences were added, so a translation that gets nothing new keeps its text as it is.
  const added = plan.sentences.some((item) => item.kind === 'add' && item.take)
  return {
    ...entry,
    language: plan.language?.choice === 'imported' ? plan.language.imported : entry.language,
    sourceLanguages: plan.sourceLanguages?.choice === 'imported' ? plan.sourceLanguages.imported : entry.sourceLanguages,
    publishing: plan.publishing?.choice === 'imported' ? plan.publishing.imported : entry.publishing,
    text: added ? textOf(sentences) : entry.text,
    sentences,
  }
}

function createEntry(plan: NewTranslationPlan, state: Pick<ImportResult, 'folderLanguages' | 'folderPublishing'>): HistoryEntry {
  const { translation } = plan
  // A translation that follows its folder takes the settings the folder has after the import; when the folder has none, it keeps its own.
  const sharedLanguages = translation.useFolderLanguages && plan.folder ? state.folderLanguages[plan.folder] : undefined
  const sharedPublishing = translation.useFolderPublishing && plan.folder ? state.folderPublishing[plan.folder] : undefined
  const next = nextStep('sentences')
  return {
    id: crypto.randomUUID(),
    title: translation.title,
    folder: plan.folder,
    language: sharedLanguages?.language ?? translation.language,
    sourceLanguages: sharedLanguages?.sourceLanguages ?? translation.sourceLanguages,
    useFolderLanguages: sharedLanguages !== undefined,
    publishing: sharedPublishing ? fromFolder(sharedPublishing, translation.publishing) : translation.publishing,
    useFolderPublishing: sharedPublishing !== undefined,
    // Print settings name translations by their titles, so they are filled in once all translations are there.
    print: defaultPrint(),
    useFolderPrint: false,
    text: translation.text,
    sentences: translation.sentences,
    createdAt: translation.createdAt,
    done: [...IMPORTED_DONE],
    open: next ? [next] : [],
    focus: '',
  }
}

/**
 * Returns the old list or record when the new one holds exactly the same values in the same order, so that a part
 * the import did not touch is not counted as changed.
 */
const unchanged = <T extends object>(old: T, next: T): T => {
  const keys = Object.keys(next)
  return keys.length === Object.keys(old).length && keys.every((key) => next[key as keyof T] === old[key as keyof T]) ? old : next
}

// The translation at the top of the sidebar: the folders come first, in their order, and then the translations without a folder.
const uppermost = (folders: string[], history: HistoryEntry[]): HistoryEntry | undefined => {
  for (const folder of folders) {
    const entry = history.find((h) => h.folder === folder)
    if (entry) return entry
  }
  return history.find((h) => !h.folder)
}

/**
 * Adds what the plan says to the state and returns the parts of the state that changed. Nothing the app has is removed.
 * A sentence conflict without a choice counts as keeping the version of the app. `file` is the plan of everything in the
 * file, which gives the order that the folders and translations are put in.
 */
export function applyImport(state: StoredState & Pick<Store, 'publishingValues'>, plan: ImportPlan, file: ImportPlan, order: ImportOrder): ImportResult {
  const allFolders = [...plan.folders.filter((folder) => !folder.exists).map((folder) => folder.name), ...state.folders]
  const folderLanguages = { ...state.folderLanguages }
  const folderPublishing = { ...state.folderPublishing }
  let history = state.history

  for (const folder of plan.folders) {
    if (folder.languages?.choice === 'imported') {
      const shared = folder.languages.imported
      folderLanguages[folder.name] = shared
      // Translations that follow the languages of their folder follow them here too, as when the languages are changed in the app.
      history = history.map((h) => (h.folder === folder.name && h.useFolderLanguages ? { ...h, language: shared.language, sourceLanguages: shared.sourceLanguages } : h))
    }
    if (folder.publishing?.choice === 'imported') {
      const shared = folder.publishing.imported
      folderPublishing[folder.name] = forFolder(shared)
      history = history.map((h) => (h.folder === folder.name && h.useFolderPublishing ? { ...h, publishing: fromFolder(shared, h.publishing) } : h))
    }
  }

  const merges = new Map<string, MergeTranslationPlan>()
  for (const item of plan.translations) if (item.kind === 'merge') merges.set(item.existingId, item)
  history = history.map((entry) => {
    const merge = merges.get(entry.id)
    return merge ? mergeInto(entry, merge) : entry
  })

  const added = plan.translations.filter((item): item is NewTranslationPlan => item.kind === 'new')
  const newEntries = added.map((item) => createEntry(item, { folderLanguages, folderPublishing }))

  const folderPrint = { ...state.folderPrint }
  const everything = [...newEntries, ...history]
  for (const folder of plan.folders) {
    if (folder.print) folderPrint[folder.name] = importedPrint(folder.print, folder.name, everything)
  }
  // A new translation in a folder that shares print settings uses them; otherwise it keeps the ones of the file.
  const created = newEntries.map((entry, i): HistoryEntry => {
    const shared = entry.folder ? folderPrint[entry.folder] : undefined
    if (shared) return { ...entry, print: shared, useFolderPrint: true }
    const own = added[i].translation.print
    return own ? { ...entry, print: importedPrint(own, entry.folder, everything) } : entry
  })
  const newIds = new Map(added.map((item, i): [number, string] => [item.index, created[i].id]))
  const ordered = orderImport({ folders: allFolders, translations: [...created, ...history] }, file, newIds, order)
  const { folders } = ordered
  history = ordered.translations

  // Every language that is now in use gets its button.
  const languages = [...state.languages]
  const used = [
    ...created.map((entry) => entry.language),
    ...plan.folders.flatMap((folder) => (folder.languages?.choice === 'imported' ? [folder.languages.imported.language] : [])),
    ...plan.translations.flatMap((item) => (item.kind === 'merge' && item.language?.choice === 'imported' ? [item.language.imported] : [])),
  ]
  for (const language of used) {
    if (language && !languages.some((known) => sameLanguage(known, language))) languages.unshift(language)
  }

  // Every publishing value that the import brings gets its button.
  const importedPublishing: Publishing[] = [
    ...created.map((entry) => entry.publishing),
    ...plan.folders.flatMap((folder) => (folder.publishing?.choice === 'imported' ? [folder.publishing.imported] : [])),
    ...plan.translations.flatMap((item) => (item.kind === 'merge' && item.publishing?.choice === 'imported' ? [item.publishing.imported] : [])),
  ]
  const publishingValues = addPublishingValues(state.publishingValues, importedPublishing)

  const dictionaries = { ...state.dictionaries }
  for (const dictionary of plan.dictionaries) {
    if (takesAnything(dictionary)) dictionaries[dictionary.language] = mergeDictionary(state.dictionaries[dictionary.language], dictionary.imported, dictionary)
  }

  // The selected translation stays selected; without one, the uppermost translation is selected.
  const current = history.find((entry) => entry.id === state.draft.id)
  const selected = current ?? uppermost(folders, history)
  // The open translation mirrors its entry in the list, so it follows when the import changed that entry, while its steps stay as they are.
  const draft = current
    ? { ...draftOf(current), done: state.draft.done, open: state.draft.open, focus: state.draft.focus }
    : selected
      ? draftOf(selected)
      : state.draft
  // The folder of the selected translation is opened, so the selection can be seen in the sidebar.
  const openFolders = selected?.folder && !state.openFolders.includes(selected.folder) ? [...state.openFolders, selected.folder] : state.openFolders

  const result: ImportResult = {
    folders: unchanged(state.folders, folders),
    openFolders,
    folderLanguages: unchanged(state.folderLanguages, folderLanguages),
    folderPublishing: unchanged(state.folderPublishing, folderPublishing),
    folderPrint: unchanged(state.folderPrint, folderPrint),
    languages,
    dictionaries: unchanged(state.dictionaries, dictionaries),
    history,
    draft,
    publishingValues,
  }
  // A folder shares data with all its translations or with none, so a folder that the import leaves only partly ticked is unticked.
  return { ...result, ...unshareIncompleteFolders(result) }
}
