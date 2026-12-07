import { useStore } from '../../store/useStore'
import { dictionaryFileName, dictionarySheetText } from '../../features/dictionary/sheet'
import type { Dictionary } from '../../features/dictionary/types'
import { SheetSaveButton } from './SheetSaveButton'

interface Props {
  /** The language of the dictionary to save. */
  language: string
  /** The part of the dictionary to save, such as the words that are shown after filtering. The whole dictionary when not given. */
  dictionary?: Dictionary
  /** Overrides the default button text. */
  label?: string
  className?: string
}

/** Saves a dictionary as a TSV file. */
export function DictionarySaveButton({ language, dictionary: part, label, className }: Props) {
  const stored = useStore((s) => s.dictionaries[language])
  const dictionary = part ?? stored
  const hasWords = !!dictionary && Object.keys(dictionary.words).length > 0

  return (
    <SheetSaveButton
      fileName={dictionaryFileName(language)}
      text={() => (dictionary ? dictionarySheetText(dictionary) : '')}
      label={label ?? (language ? `Save ${language} dictionary as TSV` : 'Save dictionary as TSV')}
      disabled={!hasWords}
      className={className}
    />
  )
}
