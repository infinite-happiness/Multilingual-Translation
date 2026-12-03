import { isDictionary, isFolderLanguages, isObject, isPublishing, isSentenceList, isSourceLanguages } from '../../lib/validate'
import { EXPORT_APP, EXPORT_VERSION, type ExportFile, type ExportedTranslation } from './format'

const isFolder = (value: unknown): boolean =>
  isObject(value) &&
  typeof value.name === 'string' &&
  value.name.trim() !== '' &&
  (value.languages === undefined || isFolderLanguages(value.languages)) &&
  (value.publishing === undefined || isPublishing(value.publishing))

const isTranslation = (value: unknown): boolean =>
  isObject(value) &&
  typeof value.folder === 'string' &&
  typeof value.title === 'string' &&
  value.title.trim() !== '' &&
  typeof value.language === 'string' &&
  typeof value.text === 'string' &&
  typeof value.useFolderLanguages === 'boolean' &&
  typeof value.useFolderPublishing === 'boolean' &&
  typeof value.createdAt === 'number' &&
  isSourceLanguages(value.sourceLanguages) &&
  isPublishing(value.publishing) &&
  isSentenceList(value.sentences)

/** Reads the text of an export file. Throws an error with a message for the user when the file cannot be imported. */
export function parseExport(text: string): ExportFile {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('This file is not a valid export file.')
  }
  if (!isObject(data) || data.app !== EXPORT_APP || typeof data.formatVersion !== 'number') {
    throw new Error('This file does not look like an export made by this app.')
  }
  if (data.formatVersion > EXPORT_VERSION) throw new Error('This file was made by a newer version of the app.')
  if (data.formatVersion < EXPORT_VERSION) throw new Error('This file was made by an older version of the app and cannot be imported.')

  const valid =
    typeof data.exportedAt === 'string' &&
    Array.isArray(data.folders) &&
    data.folders.every(isFolder) &&
    Array.isArray(data.translations) &&
    data.translations.every(isTranslation) &&
    isObject(data.dictionaries) &&
    Object.values(data.dictionaries).every(isDictionary)
  if (!valid) throw new Error('This file is damaged and cannot be imported.')

  // A translation is identified by its folder and title, so they must be unique in the file.
  const seen = new Set<string>()
  for (const translation of data.translations as ExportedTranslation[]) {
    const key = `${translation.folder.trim().toLowerCase()}\u0000${translation.title.trim().toLowerCase()}`
    if (seen.has(key)) throw new Error('This file has two translations with the same title in the same folder, so it cannot be imported.')
    seen.add(key)
  }
  return data as unknown as ExportFile
}
