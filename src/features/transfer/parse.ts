import { isLength, isMargins, isObject } from '../../lib/validate'
import type { FolderLanguages, SentenceItem, SourceLanguage } from '../../store/useStore'
import type { DictTranslation, DictWord, Dictionary } from '../dictionary/types'
import { defaultPrint, isPaperId, isPrintScope, type ExportedPrint } from '../translation/print'
import { PUBLISHING_FIELDS, emptyPublishing, type Publishing } from '../translation/publishing'
import { EXPORT_APP, EXPORT_VERSION, type ExportFile, type ExportedFolder, type ExportedTranslation } from './format'

/** What differs between an import file and the format this version of the app writes. */
export interface ImportIssues {
  /** The file was made by a newer version of the app than this one. */
  newer: boolean
  /** Values the file lacks that are replaced by something made up, which the text says. Values that are simply left empty are not reported. */
  missing: string[]
  /** Values the file has that cannot be imported, because they are not known to this version or have the wrong form. */
  ignored: string[]
}

export interface ParsedExport {
  /** Everything that could be read from the file, in the current format. */
  file: ExportFile
  issues: ImportIssues
}

export const hasIssues = (issues: ImportIssues): boolean => issues.missing.length + issues.ignored.length > 0

/**
 * Collects the issues of a file. The same message is kept once with a count, so that a value that is missing from every
 * sentence of a long text stays one readable line.
 */
class IssueLog {
  private readonly missing = new Map<string, number>()
  private readonly ignored = new Map<string, number>()

  addMissing(text: string) {
    this.missing.set(text, (this.missing.get(text) ?? 0) + 1)
  }

  addIgnored(text: string) {
    this.ignored.set(text, (this.ignored.get(text) ?? 0) + 1)
  }

  toIssues(newer: boolean): ImportIssues {
    const lines = (counts: Map<string, number>) => [...counts].map(([text, count]) => (count > 1 ? `${text} (${count} times)` : text))
    return { newer, missing: lines(this.missing), ignored: lines(this.ignored) }
  }
}

const isText = (value: unknown): value is string => typeof value === 'string'
const isFlag = (value: unknown): value is boolean => typeof value === 'boolean'
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

/** What a value is, in words, for the messages about values that have the wrong form. */
function describe(value: unknown): string {
  if (value === null) return 'nothing'
  if (Array.isArray(value)) return 'a list'
  switch (typeof value) {
    case 'string':
      return 'text'
    case 'number':
      return 'a number'
    case 'boolean':
      return 'true or false'
    default:
      return 'an object'
  }
}

/**
 * Reads one value. A value that has the wrong form is reported and replaced by the fallback. A value that is missing is replaced by the
 * fallback too, and only reported when `warnMissing` is set, which is for fallbacks that are a guess and not simply empty.
 */
function readValue<T>(
  source: Record<string, unknown>,
  key: string,
  where: string,
  log: IssueLog,
  accepts: (value: unknown) => value is T,
  expected: string,
  fallback: T,
  warnMissing = false,
): T {
  const value = source[key]
  if (accepts(value)) return value
  if (value !== undefined) log.addIgnored(`${where}: ${key} (expected ${expected}, found ${describe(value)}, left empty)`)
  else if (warnMissing) log.addMissing(`${where}: ${key}`)
  return fallback
}

const readText = (source: Record<string, unknown>, key: string, where: string, log: IssueLog) => readValue(source, key, where, log, isText, 'text', '')
const readFlag = (source: Record<string, unknown>, key: string, where: string, log: IssueLog) => readValue(source, key, where, log, isFlag, 'true or false', false)

/** Reads a time. When it is missing or wrong, the time that was worked out from the file is used instead. */
function readTime(source: Record<string, unknown>, key: string, where: string, log: IssueLog, fallback: number): number {
  const value = source[key]
  if (isNumber(value)) return value
  if (value === undefined) log.addMissing(`${where}: ${key} (taken from the date of the file)`)
  else log.addIgnored(`${where}: ${key} (expected a number, found ${describe(value)}, taken from the date of the file)`)
  return fallback
}

function readList(source: Record<string, unknown>, key: string, where: string, log: IssueLog): unknown[] {
  const value = source[key]
  if (Array.isArray(value)) return value
  if (value !== undefined) log.addIgnored(`${where}: ${key} (expected a list, found ${describe(value)}, left empty)`)
  return []
}

function readRecord(source: Record<string, unknown>, key: string, where: string, log: IssueLog): Record<string, unknown> {
  const value = source[key]
  if (isObject(value)) return value
  if (value !== undefined) log.addIgnored(`${where}: ${key} (expected an object, found ${describe(value)}, left empty)`)
  return {}
}

/** The entries of a list that are objects. The others cannot be read and are reported. */
function onlyObjects(items: unknown[], where: string, log: IssueLog): Record<string, unknown>[] {
  return items.filter((item): item is Record<string, unknown> => {
    if (isObject(item)) return true
    log.addIgnored(`${where}: an entry (expected an object, found ${describe(item)}, left out)`)
    return false
  })
}

/** An object of which every value is text. Other values are reported and left out. */
function readTextMap(source: Record<string, unknown>, key: string, where: string, log: IssueLog): Record<string, string> {
  const result: Record<string, string> = {}
  for (const [name, value] of Object.entries(readRecord(source, key, where, log))) {
    if (isText(value)) result[name] = value
    else log.addIgnored(`${where}: ${key} entry “${name}” (expected text, found ${describe(value)}, left out)`)
  }
  return result
}

/** Reports the keys of an object that this version of the app does not know. */
function reportUnknownKeys(source: Record<string, unknown>, known: readonly string[], where: string, log: IssueLog) {
  for (const key of Object.keys(source)) {
    if (!known.includes(key)) log.addIgnored(`${where}: ${key} (not known to this version of the app)`)
  }
}

/** The first name of the form untitled-N that is not taken yet. The name is marked as taken. */
function takeUntitled(taken: Set<string>): string {
  let number = 1
  while (taken.has(`untitled-${number}`)) number += 1
  const name = `untitled-${number}`
  taken.add(name)
  return name
}

const hasText = (value: unknown): value is string => isText(value) && value.trim() !== ''
const nameKey = (name: string) => name.trim().toLowerCase()

function readSourceLanguages(source: Record<string, unknown>, where: string, log: IssueLog): SourceLanguage[] {
  const place = `${where}, source languages`
  return onlyObjects(readList(source, 'sourceLanguages', where, log), place, log).map((item) => {
    reportUnknownKeys(item, ['name', 'translate', 'transliterate'], place, log)
    const language: SourceLanguage = { name: readText(item, 'name', place, log), translate: readFlag(item, 'translate', place, log) }
    // The flag is only written when it is set, so it is only reported when it is there in the wrong form.
    if (item.transliterate === true) language.transliterate = true
    else if (item.transliterate !== undefined && !isFlag(item.transliterate)) log.addIgnored(`${place}: transliterate (expected true or false, found ${describe(item.transliterate)}, left out)`)
    return language
  })
}

/** The languages of a folder, which a folder may leave out. */
function readFolderLanguages(value: unknown, where: string, log: IssueLog): FolderLanguages | undefined {
  if (value === undefined) return undefined
  if (!isObject(value)) {
    log.addIgnored(`${where}: languages (expected an object, found ${describe(value)}, left out)`)
    return undefined
  }
  const place = `${where}, languages`
  reportUnknownKeys(value, ['language', 'sourceLanguages'], place, log)
  return { language: readText(value, 'language', place, log), sourceLanguages: readSourceLanguages(value, place, log) }
}

/**
 * The publishing data of a translation or a folder. A folder does not keep a source text URL, since that belongs to the
 * translation itself, so for a folder the URL is left empty whatever the file says.
 */
function readPublishing(value: unknown, where: string, log: IssueLog, forFolder: boolean): Publishing {
  const publishing = emptyPublishing()
  if (!isObject(value)) {
    if (value !== undefined) log.addIgnored(`${where}: publishing (expected an object, found ${describe(value)}, left empty)`)
    return publishing
  }
  const place = `${where}, publishing`
  reportUnknownKeys(value, [...PUBLISHING_FIELDS.map(({ key }) => key), 'sourceUrl'], place, log)
  for (const { key } of PUBLISHING_FIELDS) publishing[key] = readText(value, key, place, log)
  if (!forFolder) publishing.sourceUrl = readText(value, 'sourceUrl', place, log)
  return publishing
}

/** Print settings, which may be left out wholly or in part, so their absence is not reported. */
function readPrint(value: unknown, where: string, log: IssueLog): ExportedPrint | undefined {
  if (value === undefined) return undefined
  if (!isObject(value)) {
    log.addIgnored(`${where}: print (expected an object, found ${describe(value)}, left out)`)
    return undefined
  }
  const place = `${where}, print`
  const fallback = defaultPrint()
  reportUnknownKeys(value, Object.keys(fallback), place, log)
  const flag = (key: 'originals' | 'notes' | 'markdownNotes') => readValue(value, key, place, log, isFlag, 'true or false', fallback[key])
  const texts = (key: 'order' | 'excluded' | 'uncommented') => readList(value, key, place, log).filter(isText)
  return {
    scope: readValue(value, 'scope', place, log, isPrintScope, 'a known choice', fallback.scope),
    originals: flag('originals'),
    notes: flag('notes'),
    markdownNotes: flag('markdownNotes'),
    order: texts('order'),
    excluded: texts('excluded'),
    uncommented: texts('uncommented'),
    paper: readValue(value, 'paper', place, log, isPaperId, 'a known paper size', fallback.paper),
    width: readValue(value, 'width', place, log, isLength, 'a length', fallback.width),
    height: readValue(value, 'height', place, log, isLength, 'a length', fallback.height),
    margins: readValue(value, 'margins', place, log, isMargins, 'four lengths', fallback.margins),
  }
}

function readSentences(source: Record<string, unknown>, where: string, log: IssueLog): SentenceItem[] {
  const place = `${where}, sentences`
  return onlyObjects(readList(source, 'sentences', where, log), place, log).map((item) => {
    reportUnknownKeys(item, ['original', 'translation', 'completed', 'paragraphEnd', 'comment'], place, log)
    const sentence: SentenceItem = {
      original: readText(item, 'original', place, log),
      translation: readText(item, 'translation', place, log),
      completed: readFlag(item, 'completed', place, log),
      paragraphEnd: readFlag(item, 'paragraphEnd', place, log),
    }
    // The comment is optional, so it is only reported when it is there in the wrong form.
    if (isText(item.comment)) sentence.comment = item.comment
    else if (item.comment !== undefined) log.addIgnored(`${place}: comment (expected text, found ${describe(item.comment)}, left out)`)
    return sentence
  })
}

function readDictWord(key: string, value: unknown, where: string, log: IssueLog): DictWord | undefined {
  if (!isObject(value)) {
    log.addIgnored(`${where}: word “${key}” (expected an object, found ${describe(value)}, left out)`)
    return undefined
  }
  const place = `${where}, word “${key}”`
  reportUnknownKeys(value, ['word', 'capitalized', 'language', 'translations', 'custom'], place, log)
  const rowPlace = `${place}, translations`
  const translations: DictTranslation[] = onlyObjects(readList(value, 'translations', place, log), rowPlace, log).map((row) => {
    reportUnknownKeys(row, ['id', 'text', 'example'], rowPlace, log)
    // The rows are told apart by their id, so a row without one gets a new id instead of an empty one.
    let id = row.id
    if (!hasText(id)) {
      log.addMissing(`${rowPlace}: id (a new one was made)`)
      id = crypto.randomUUID()
    }
    return {
      id: id as string,
      text: readText(row, 'text', rowPlace, log),
      example: readText(row, 'example', rowPlace, log),
    }
  })
  return {
    // The entry is stored under its lower-case word, so that is the best guess for a word that is missing.
    word: readValue(value, 'word', place, log, isText, 'text', '', true) || key,
    capitalized: readFlag(value, 'capitalized', place, log),
    language: readText(value, 'language', place, log),
    translations,
    custom: readTextMap(value, 'custom', place, log),
  }
}

function readDictionary(language: string, value: unknown, log: IssueLog): Dictionary | undefined {
  const where = `Dictionary “${language}”`
  if (!isObject(value)) {
    log.addIgnored(`${where}: the whole dictionary (expected an object, found ${describe(value)}, left out)`)
    return undefined
  }
  reportUnknownKeys(value, ['fields', 'aliases', 'words'], where, log)
  const fields = readList(value, 'fields', where, log).filter((field): field is string => {
    if (isText(field)) return true
    log.addIgnored(`${where}: fields entry (expected text, found ${describe(field)}, left out)`)
    return false
  })
  const words: Record<string, DictWord> = {}
  for (const [key, raw] of Object.entries(readRecord(value, 'words', where, log))) {
    const word = readDictWord(key, raw, where, log)
    if (word) words[key] = word
  }
  return { fields, aliases: readTextMap(value, 'aliases', where, log), words }
}

/**
 * Reads the text of an export file as far as it can be understood, and reports what differs from the current format. Files
 * from older and newer versions are read the same way: what is missing becomes empty, and what is not understood is left out.
 * Throws an error with a message for the user when nothing can be imported from the file.
 *
 * @param fileDate The date of the file in milliseconds, which stands in for the creation time of translations that have none.
 */
export function parseExport(text: string, fileDate: number): ParsedExport {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('This file is not a valid export file.')
  }
  if (!isObject(data) || data.app !== EXPORT_APP) throw new Error('This file does not look like an export made by this app.')

  const log = new IssueLog()
  const where = 'File'
  reportUnknownKeys(data, ['app', 'formatVersion', 'exportedAt', 'folders', 'translations', 'dictionaries'], where, log)

  const formatVersion = readValue(data, 'formatVersion', where, log, isNumber, 'a number', EXPORT_VERSION, true)
  // The time of the export is the best guess for a translation without a creation time, then the date of the file, then now.
  const exportedMs = isText(data.exportedAt) ? Date.parse(data.exportedAt) : NaN
  const fallbackTime = Number.isFinite(exportedMs) ? exportedMs : fileDate > 0 ? fileDate : Date.now()
  const exportedAt = readValue(data, 'exportedAt', where, log, isText, 'text', new Date(fallbackTime).toISOString(), true)

  const folderEntries = onlyObjects(readList(data, 'folders', where, log), `${where}, folders`, log)
  const takenFolderNames = new Set(folderEntries.filter((entry) => hasText(entry.name)).map((entry) => nameKey(entry.name as string)))
  const folders: ExportedFolder[] = folderEntries.map((entry) => {
    let name = entry.name
    if (!hasText(name)) {
      name = takeUntitled(takenFolderNames)
      log.addMissing(`${where}, folders: name (named ${name})`)
    }
    const place = `Folder “${name}”`
    reportUnknownKeys(entry, ['name', 'languages', 'publishing', 'print'], place, log)
    const folder: ExportedFolder = { name: name as string }
    const languages = readFolderLanguages(entry.languages, place, log)
    if (languages) folder.languages = languages
    if (entry.publishing !== undefined) folder.publishing = readPublishing(entry.publishing, place, log, true)
    const print = readPrint(entry.print, place, log)
    if (print) folder.print = print
    return folder
  })

  const translationEntries = onlyObjects(readList(data, 'translations', where, log), `${where}, translations`, log)
  // The titles that are taken in each folder, so that a title that is made up never matches one that the file has.
  const takenTitles = new Map<string, Set<string>>()
  const titlesIn = (folder: string) => {
    const key = nameKey(folder)
    let titles = takenTitles.get(key)
    if (!titles) takenTitles.set(key, (titles = new Set()))
    return titles
  }
  for (const entry of translationEntries) {
    if (hasText(entry.title)) titlesIn(isText(entry.folder) ? entry.folder : '').add(nameKey(entry.title))
  }
  const translations: ExportedTranslation[] = translationEntries.map((entry) => {
    const folderName = isText(entry.folder) ? entry.folder : ''
    let title = entry.title
    const titleMissing = !hasText(title)
    if (!hasText(title)) title = takeUntitled(titlesIn(folderName))
    const place = `Translation “${title}”${folderName.trim() ? ` in folder “${folderName}”` : ''}`
    if (titleMissing) log.addMissing(`${place}: title (named ${title})`)
    reportUnknownKeys(
      entry,
      ['folder', 'title', 'language', 'sourceLanguages', 'useFolderLanguages', 'publishing', 'useFolderPublishing', 'print', 'useFolderPrint', 'text', 'sentences', 'createdAt'],
      place,
      log,
    )
    return {
      folder: readText(entry, 'folder', place, log),
      title: title as string,
      language: readText(entry, 'language', place, log),
      sourceLanguages: readSourceLanguages(entry, place, log),
      useFolderLanguages: readFlag(entry, 'useFolderLanguages', place, log),
      publishing: readPublishing(entry.publishing, place, log, false),
      useFolderPublishing: readFlag(entry, 'useFolderPublishing', place, log),
      print: readPrint(entry.print, place, log),
      useFolderPrint: readFlag(entry, 'useFolderPrint', place, log),
      text: readText(entry, 'text', place, log),
      sentences: readSentences(entry, place, log),
      createdAt: readTime(entry, 'createdAt', place, log, fallbackTime),
    }
  })

  const dictionaries: Record<string, Dictionary> = {}
  for (const [language, raw] of Object.entries(readRecord(data, 'dictionaries', where, log))) {
    const dictionary = readDictionary(language, raw, log)
    if (dictionary) dictionaries[language] = dictionary
  }

  // A translation is identified by its folder and title, so they must be unique in the file.
  const seen = new Set<string>()
  for (const translation of translations) {
    const key = `${nameKey(translation.folder)}\u0000${nameKey(translation.title)}`
    if (seen.has(key)) throw new Error('This file has two translations with the same title in the same folder, so it cannot be imported.')
    seen.add(key)
  }

  return {
    file: { app: EXPORT_APP, formatVersion, exportedAt, folders, translations, dictionaries },
    issues: log.toIssues(formatVersion > EXPORT_VERSION),
  }
}
