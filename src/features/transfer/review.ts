import { plural } from '../../lib/plural'
import type { ExportFile } from './format'
import { sameName, type DictionaryPlan, type FolderPlan, type ImportPlan, type ImportSelection, type MergeTranslationPlan, type Side, type TranslationPlan } from './plan'
import { folderState, type TreeData, type TreeFolder, type TreeItem, type TreeSelection } from './selection'

// What the import dialog needs to show a plan, let the user change its choices and report what was done.

// Something is up to date when importing it would change nothing.
const isTranslationUpToDate = (translation: TranslationPlan) =>
  translation.kind === 'merge' && !translation.language && !translation.sourceLanguages && !translation.publishing && translation.sentences.every((sentence) => sentence.kind === 'keep')

const isFolderUpToDate = (folder: FolderPlan) => folder.exists && !folder.languages && !folder.publishing

const isDictionaryUpToDate = (dictionary: DictionaryPlan) =>
  dictionary.exists && dictionary.newWords === 0 && dictionary.newRows === 0 && dictionary.newLinks === 0 && dictionary.newFields === 0

function describeTranslation(translation: TranslationPlan): string {
  if (translation.kind === 'new') return 'New translation'
  const differing = translation.sentences.filter((sentence) => sentence.kind === 'differs').length
  const onlyInFile = translation.sentences.filter((sentence) => sentence.kind === 'add').length
  const parts = [
    differing > 0 && plural(differing, 'sentence differs', 'sentences differ'),
    onlyInFile > 0 && `${plural(onlyInFile, 'sentence', 'sentences')} only in the file`,
    (translation.language || translation.sourceLanguages || translation.publishing) && 'settings differ',
  ].filter(Boolean)
  return `Exists, ${parts.join(', ')}`
}

function describeFolder(folder: FolderPlan | undefined, translations: number): string | undefined {
  const count = translations > 0 ? `, ${plural(translations, 'translation', 'translations')}` : ''
  if (!folder || !folder.exists) return `New folder${count}`
  if (folder.languages || folder.publishing) return `Settings differ${count}`
  return undefined
}

function describeDictionary(dictionary: DictionaryPlan): string {
  const parts = [
    dictionary.newWords > 0 && plural(dictionary.newWords, 'new word', 'new words'),
    dictionary.newRows > 0 && plural(dictionary.newRows, 'new translation row', 'new translation rows'),
    dictionary.newLinks > 0 && plural(dictionary.newLinks, 'new link', 'new links'),
    dictionary.newFields > 0 && plural(dictionary.newFields, 'new field', 'new fields'),
    dictionary.skipped.length > 0 && `${plural(dictionary.skipped.length, 'word', 'words')} left out because they are links here`,
  ].filter(Boolean)
  return `${dictionary.exists ? '' : 'New dictionary: '}${parts.join(', ')}`
}

/** What is already in the app and is therefore left out of the list, by name. */
export interface UpToDate {
  folders: string[]
  translations: string[]
  dictionaries: string[]
}

export interface ImportView {
  /** What there is to choose from. The ids of the translations are their positions in the file. */
  tree: TreeData
  upToDate: UpToDate
}

/** Splits the content of a file into what can be imported, as a list with checkboxes, and what is up to date already. */
export function importView(file: ExportFile, plan: ImportPlan): ImportView {
  const translationPlans = new Map(plan.translations.map((translation): [number, TranslationPlan] => [translation.index, translation]))
  const upToDate: UpToDate = { folders: [], translations: [], dictionaries: [] }

  const itemsOf = (folder: string): TreeItem[] =>
    file.translations.flatMap((translation, index): TreeItem[] => {
      const item = translationPlans.get(index)
      if (!item || !sameName(translation.folder, folder)) return []
      if (isTranslationUpToDate(item)) {
        upToDate.translations.push(translation.folder.trim() ? `${translation.folder} / ${translation.title}` : translation.title)
        return []
      }
      return [{ id: String(index), label: translation.title, detail: describeTranslation(item) }]
    })

  // A folder is listed under its name in the file, whether the file lists it itself or only its translations mention it.
  const names: string[] = []
  for (const name of [...file.folders.map((folder) => folder.name), ...file.translations.map((translation) => translation.folder)]) {
    if (name.trim() && !names.some((known) => sameName(known, name))) names.push(name)
  }

  const folders: TreeFolder[] = []
  for (const name of names) {
    const items = itemsOf(name)
    const folderPlan = plan.folders.find((folder) => sameName(folder.name, name))
    if (items.length === 0 && (!folderPlan || isFolderUpToDate(folderPlan))) {
      // A folder that only has up to date translations is covered by those.
      if (!file.translations.some((translation) => sameName(translation.folder, name))) upToDate.folders.push(name)
      continue
    }
    folders.push({ name, items, detail: describeFolder(folderPlan, items.length) })
  }

  const dictionaries: TreeItem[] = []
  for (const dictionary of plan.dictionaries) {
    if (isDictionaryUpToDate(dictionary)) upToDate.dictionaries.push(dictionary.fileLanguage)
    else dictionaries.push({ id: dictionary.fileLanguage, label: dictionary.fileLanguage, detail: describeDictionary(dictionary) })
  }

  return { tree: { folders, loose: itemsOf(''), dictionaries }, upToDate }
}

/** What to import for what is ticked. A folder comes along when anything in it is ticked. */
export const toImportSelection = (tree: TreeData, selection: TreeSelection): ImportSelection => ({
  folders: tree.folders.filter((folder) => folderState(folder, selection) !== 'none').map((folder) => folder.name),
  translations: [...selection.items].map(Number),
  dictionaries: [...selection.dictionaries],
})

/** The part of a plan that is ticked, with the choices that were made. */
export function restrictPlan(plan: ImportPlan, selection: ImportSelection): ImportPlan {
  const chosen = new Set(selection.translations)
  const translations = plan.translations.filter((translation) => chosen.has(translation.index))
  return {
    translations,
    folders: plan.folders.filter(
      (folder) => selection.folders.some((name) => sameName(name, folder.name)) || translations.some((translation) => sameName(translation.folder, folder.name)),
    ),
    dictionaries: plan.dictionaries.filter((dictionary) => selection.dictionaries.includes(dictionary.fileLanguage)),
  }
}

/** Whether the user has something to decide: an existing translation that gets sentences or settings, or a folder whose settings differ. */
export const needsReview = (plan: ImportPlan): boolean =>
  plan.translations.some((translation) => translation.kind === 'merge') || plan.folders.some((folder) => folder.exists && Boolean(folder.languages || folder.publishing))

// The functions below return a new plan with one choice changed. Translations are found by their position in the file, and
// sentences by their position in the sentence list of the plan.

const changeTranslation = (plan: ImportPlan, index: number, change: (translation: MergeTranslationPlan) => MergeTranslationPlan): ImportPlan => ({
  ...plan,
  translations: plan.translations.map((translation) => (translation.kind === 'merge' && translation.index === index ? change(translation) : translation)),
})

export const setSentenceChoice = (plan: ImportPlan, index: number, position: number, choice: Side): ImportPlan =>
  changeTranslation(plan, index, (translation) => ({
    ...translation,
    sentences: translation.sentences.map((sentence, i) => (i === position && sentence.kind === 'differs' ? { ...sentence, choice } : sentence)),
  }))

export const setSentenceTake = (plan: ImportPlan, index: number, position: number, take: boolean): ImportPlan =>
  changeTranslation(plan, index, (translation) => ({
    ...translation,
    sentences: translation.sentences.map((sentence, i) => (i === position && sentence.kind === 'add' ? { ...sentence, take } : sentence)),
  }))

export function setSettingChoice(plan: ImportPlan, index: number, key: 'language' | 'sourceLanguages' | 'publishing', choice: Side): ImportPlan {
  return changeTranslation(plan, index, (translation) => {
    if (key === 'language' && translation.language) return { ...translation, language: { ...translation.language, choice } }
    if (key === 'sourceLanguages' && translation.sourceLanguages) return { ...translation, sourceLanguages: { ...translation.sourceLanguages, choice } }
    if (key === 'publishing' && translation.publishing) return { ...translation, publishing: { ...translation.publishing, choice } }
    return translation
  })
}

export const setFolderChoice = (plan: ImportPlan, name: string, key: 'languages' | 'publishing', choice: Side): ImportPlan => ({
  ...plan,
  folders: plan.folders.map((folder) => {
    if (folder.name !== name) return folder
    if (key === 'languages' && folder.languages) return { ...folder, languages: { ...folder.languages, choice } }
    if (key === 'publishing' && folder.publishing) return { ...folder, publishing: { ...folder.publishing, choice } }
    return folder
  }),
})

/** Gives every differing sentence that has no choice yet the existing version. Choices that were made stay. */
export const keepExistingForRemaining = (plan: ImportPlan): ImportPlan => ({
  ...plan,
  translations: plan.translations.map((translation) =>
    translation.kind === 'merge'
      ? { ...translation, sentences: translation.sentences.map((sentence) => (sentence.kind === 'differs' && sentence.choice === null ? { ...sentence, choice: 'mine' as const } : sentence)) }
      : translation,
  ),
})

/** What an import did. */
export interface ImportSummary {
  addedTranslations: number
  changedTranslations: number
  replacedSentences: number
  addedSentences: number
  newFolders: number
  newDictionaries: number
  newWords: number
  newRows: number
  newLinks: number
}

const changesTranslation = (translation: MergeTranslationPlan) =>
  translation.language?.choice === 'imported' ||
  translation.sourceLanguages?.choice === 'imported' ||
  translation.publishing?.choice === 'imported' ||
  translation.sentences.some((sentence) => (sentence.kind === 'differs' && sentence.choice === 'imported') || (sentence.kind === 'add' && sentence.take))

/** Counts what applying the plan changes. */
export function summarize(plan: ImportPlan): ImportSummary {
  const merges = plan.translations.filter((translation): translation is MergeTranslationPlan => translation.kind === 'merge')
  const sentences = merges.flatMap((translation) => translation.sentences)
  return {
    addedTranslations: plan.translations.filter((translation) => translation.kind === 'new').length,
    changedTranslations: merges.filter(changesTranslation).length,
    replacedSentences: sentences.filter((sentence) => sentence.kind === 'differs' && sentence.choice === 'imported').length,
    addedSentences: sentences.filter((sentence) => sentence.kind === 'add' && sentence.take).length,
    newFolders: plan.folders.filter((folder) => !folder.exists).length,
    newDictionaries: plan.dictionaries.filter((dictionary) => !dictionary.exists).length,
    newWords: plan.dictionaries.reduce((total, dictionary) => total + dictionary.newWords, 0),
    newRows: plan.dictionaries.reduce((total, dictionary) => total + dictionary.newRows, 0),
    newLinks: plan.dictionaries.reduce((total, dictionary) => total + dictionary.newLinks, 0),
  }
}
