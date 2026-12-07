import { useStore } from '../../store/useStore'
import { dictionarySheetText } from '../../features/dictionary/sheet'
import type { Dictionary } from '../../features/dictionary/types'
import { useCopy } from '../../lib/useCopy'

interface Props {
  /** The language of the dictionary to copy. */
  language: string
  /** The part of the dictionary to copy, such as the words that are shown after filtering. The whole dictionary when not given. */
  dictionary?: Dictionary
  /** Overrides the default button text. */
  label?: string
  className?: string
}

/** Copies a dictionary to the clipboard for pasting into a spreadsheet. */
export function DictionaryCopyButton({
  language,
  dictionary: part,
  label: idleLabel,
  className = 'rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted) disabled:opacity-40',
}: Props) {
  const stored = useStore((s) => s.dictionaries[language])
  const dictionary = part ?? stored
  const { copy, label } = useCopy<'dictionary'>()
  const hasWords = !!dictionary && Object.keys(dictionary.words).length > 0

  return (
    <button
      type="button"
      disabled={!hasWords}
      onClick={() => dictionary && copy('dictionary', dictionarySheetText(dictionary))}
      className={className}
    >
      {label('dictionary', idleLabel ?? (language ? `Copy ${language} dictionary to spreadsheet` : 'Copy dictionary to spreadsheet'))}
    </button>
  )
}
