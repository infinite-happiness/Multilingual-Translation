import { isPaperId, isPrintScope, MARGIN_FIELDS, type Margins } from '../features/translation/print'
import { PUBLISHING_FIELDS } from '../features/translation/publishing'

// Checks of data that comes from outside the running app (saved records, backup and export files). Data in the wrong shape
// would break the app as soon as it is shown, so it has to be refused before it gets into the store.

export const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

const isString = (value: unknown): value is string => typeof value === 'string'

export const isSourceLanguages = (value: unknown): boolean =>
  Array.isArray(value) && value.every((source) => isObject(source) && isString(source.name) && typeof source.translate === 'boolean')

export const isFolderLanguages = (value: unknown): boolean => isObject(value) && isString(value.language) && isSourceLanguages(value.sourceLanguages)

export const isPublishing = (value: unknown): boolean => isObject(value) && PUBLISHING_FIELDS.every(({ key }) => isString(value[key])) && isString(value.sourceUrl)

const isStringList = (value: unknown): boolean => Array.isArray(value) && value.every(isString)

export const isLength = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0

export const isMargins = (value: unknown): value is Margins => isObject(value) && MARGIN_FIELDS.every(({ key }) => isLength(value[key]))

export const isPrint = (value: unknown): boolean =>
  isObject(value) &&
  isPrintScope(value.scope) &&
  isPaperId(value.paper) &&
  isLength(value.width) &&
  isLength(value.height) &&
  isMargins(value.margins) &&
  ['originals', 'notes', 'markdownNotes'].every((key) => typeof value[key] === 'boolean') &&
  ['order', 'excluded', 'uncommented'].every((key) => isStringList(value[key]))

export const isSentenceList = (value: unknown): boolean =>
  Array.isArray(value) &&
  value.every(
    (sentence) =>
      isObject(sentence) &&
      isString(sentence.original) &&
      isString(sentence.translation) &&
      typeof sentence.completed === 'boolean' &&
      typeof sentence.paragraphEnd === 'boolean' &&
      (sentence.comment === undefined || isString(sentence.comment)),
  )

const isDictWord = (value: unknown): boolean =>
  isObject(value) &&
  isString(value.word) &&
  typeof value.capitalized === 'boolean' &&
  isString(value.language) &&
  isObject(value.custom) &&
  Object.values(value.custom).every(isString) &&
  Array.isArray(value.translations) &&
  value.translations.every((row) => isObject(row) && ['id', 'text', 'example'].every((key) => isString(row[key])))

export const isDictionary = (value: unknown): boolean =>
  isObject(value) &&
  Array.isArray(value.fields) &&
  value.fields.every(isString) &&
  isObject(value.aliases) &&
  Object.values(value.aliases).every(isString) &&
  isObject(value.words) &&
  Object.values(value.words).every(isDictWord)
