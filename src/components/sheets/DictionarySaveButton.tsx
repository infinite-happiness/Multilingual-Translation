import { useState } from 'react'
import { useStore } from '../../store/useStore'
import { dictionaryFileName, dictionarySheetText } from '../../features/dictionary/sheet'
import type { Dictionary } from '../../features/dictionary/types'
import { saveTextAs, TSV_FILE } from '../../lib/download'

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
export function DictionarySaveButton({
  language,
  dictionary: part,
  label,
  className = 'rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted) disabled:opacity-40',
}: Props) {
  const stored = useStore((s) => s.dictionaries[language])
  const dictionary = part ?? stored
  const [failed, setFailed] = useState(false)
  const hasWords = !!dictionary && Object.keys(dictionary.words).length > 0

  const save = () => {
    if (!dictionary) return
    setFailed(false)
    // The browser only opens its file dialog for something the user just did, so the text is made and saved straight in the click.
    saveTextAs(dictionaryFileName(language), dictionarySheetText(dictionary), TSV_FILE).catch(() => setFailed(true))
  }

  return (
    <button type="button" disabled={!hasWords} onClick={save} className={className}>
      {failed ? 'Could not save the file' : (label ?? (language ? `Save ${language} dictionary as TSV` : 'Save dictionary as TSV'))}
    </button>
  )
}
