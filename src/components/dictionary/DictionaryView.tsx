import { useState } from 'react'
import { useStore } from '../../store/useStore'
import { entryMatches } from '../../features/dictionary/search'
import { aliasesOf, displayWord, wordKey, type DictWord } from '../../features/dictionary/types'
import { WordCard } from './WordCard'
import { WordDialog } from './WordDialog'
import { DictionaryImportDialog } from './DictionaryImportDialog'
import { ConfirmDialog } from '../ConfirmDialog'
import { DictionaryCopyButton } from '../sheets/DictionaryCopyButton'
import { DictionarySaveButton } from '../sheets/DictionarySaveButton'
import { fieldClass, secondaryButton } from './styles'

interface Props {
  language: string
  onBack: () => void
}

/** All words of one language's dictionary, filterable with a search field. */
export function DictionaryView({ language, onBack }: Props) {
  const dictionary = useStore((s) => s.dictionaries[language])
  const [query, setQuery] = useState('')
  const [openWord, setOpenWord] = useState<string | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [adding, setAdding] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [wordToDelete, setWordToDelete] = useState<DictWord | null>(null)
  // Languages whose words are hidden. Keeping the hidden ones, not the shown ones, means a language that appears later is shown right away.
  const [hiddenLanguages, setHiddenLanguages] = useState<Set<string>>(() => new Set())
  const deleteDictionary = useStore((s) => s.deleteDictionary)
  const deleteWord = useStore((s) => s.deleteWord)

  const words = Object.values(dictionary?.words ?? {}).sort((a, b) => displayWord(a).localeCompare(displayWord(b)))
  // The languages the words are in, with the words that have no language (shown as "(none)") last.
  const languages = [...new Set(words.map((entry) => entry.language))].sort((a, b) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)))
  const visibleLanguages = languages.filter((l) => !hiddenLanguages.has(l))
  // When only hidden languages are left, which can happen after words were deleted, all languages are shown.
  const ticked = new Set(visibleLanguages.length > 0 ? visibleLanguages : languages)
  const filtering = query.trim() !== '' || ticked.size < languages.length
  const shown = words.filter((entry) => ticked.has(entry.language) && entryMatches(entry, query, aliasesOf(dictionary, entry)))
  const count = filtering ? `${shown.length} of ${words.length}` : `${words.length}`
  // What the save and copy buttons use: only the words that are shown, so the search and the ticked languages apply to them too.
  const shownDictionary = dictionary && { ...dictionary, words: Object.fromEntries(shown.map((entry) => [wordKey(entry.word), entry])) }

  // The last ticked language cannot be unticked, so there is always something to show.
  const toggleLanguage = (wordLanguage: string) => {
    if (ticked.has(wordLanguage) && ticked.size === 1) return
    setHiddenLanguages((hidden) => {
      const next = new Set(hidden)
      if (ticked.has(wordLanguage)) next.add(wordLanguage)
      else next.delete(wordLanguage)
      return next
    })
  }
  const linkedToDeleted = wordToDelete ? aliasesOf(dictionary, wordToDelete) : []

  return (
    <div className="mx-auto max-w-5xl">
      {/* Stays in view so the search field is reachable while scrolling a long dictionary. */}
      <div className="sticky top-0 z-10 space-y-3 bg-(--bg) pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-medium">Dictionary · {language}</h1>
            <p className="text-sm text-(--muted)">
              {count} {words.length === 1 ? 'word' : 'words'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setAdding(true)} className={secondaryButton}>
              Add word
            </button>
            <DictionarySaveButton language={language} dictionary={shownDictionary} label="Save as TSV" className={secondaryButton} />
            <DictionaryCopyButton language={language} dictionary={shownDictionary} label="Copy to spreadsheet" className={secondaryButton} />
            <button type="button" onClick={() => setImportOpen(true)} className={secondaryButton}>
              Import
            </button>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              disabled={!dictionary}
              className={`${secondaryButton} text-(--tone-red)`}
            >
              Delete dictionary
            </button>
            <button type="button" onClick={onBack} className={secondaryButton}>
              Back to translation
            </button>
          </div>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search the dictionary"
          placeholder="Search words, translations, examples and fields"
          className={fieldClass}
        />
        {/* A single language has nothing to choose between. */}
        {languages.length > 1 && (
          <div role="group" aria-label="Languages to show" className="flex flex-wrap gap-2">
            {languages.map((wordLanguage) => {
              const isTicked = ticked.has(wordLanguage)
              const isLast = isTicked && ticked.size === 1
              return (
                <label
                  key={wordLanguage}
                  title={isLast ? 'At least one language must stay ticked' : undefined}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm ${isLast ? 'cursor-not-allowed' : 'cursor-pointer'} ${
                    isTicked ? 'border-(--accent)' : 'border-(--line) text-(--muted)'
                  }`}
                >
                  <input type="checkbox" checked={isTicked} disabled={isLast} onChange={() => toggleLanguage(wordLanguage)} className="size-4 accent-(--accent)" />
                  {wordLanguage || '(none)'}
                </label>
              )
            })}
          </div>
        )}
      </div>

      {words.length === 0 ? (
        <p className="mt-4 text-(--muted)">No words yet. Click a word in the sentence-by-sentence step to add it.</p>
      ) : shown.length === 0 ? (
        <p className="mt-4 text-(--muted)">No words match your search or the ticked languages.</p>
      ) : (
        <div className="mt-3 space-y-1.5">
          {shown.map((entry) => (
            <WordCard key={entry.word.toLowerCase()} entry={entry} aliases={aliasesOf(dictionary, entry)} onOpen={() => setOpenWord(entry.word)} onDelete={() => setWordToDelete(entry)} />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={deleteOpen}
        title={`Delete the ${language} dictionary?`}
        confirmLabel="Delete dictionary"
        onConfirm={() => {
          deleteDictionary(language)
          setDeleteOpen(false)
        }}
        onClose={() => setDeleteOpen(false)}
      >
        <p>
          This deletes all {words.length} {words.length === 1 ? 'word' : 'words'} with their translations, examples and custom fields. The language and
          your translations are not affected.
        </p>
      </ConfirmDialog>
      <DictionaryImportDialog open={importOpen} language={language} onClose={() => setImportOpen(false)} />
      <WordDialog
        word={openWord}
        creating={adding}
        language={language}
        onClose={() => {
          setOpenWord(null)
          setAdding(false)
        }}
      />
      <ConfirmDialog
        open={!!wordToDelete}
        title={`Delete “${wordToDelete ? displayWord(wordToDelete) : ''}”?`}
        confirmLabel="Delete word"
        onConfirm={() => {
          if (wordToDelete) deleteWord(language, wordToDelete.word)
          setWordToDelete(null)
        }}
        onClose={() => setWordToDelete(null)}
      >
        <p>
          This deletes the word with its {wordToDelete?.translations.length ?? 0}{' '}
          {wordToDelete?.translations.length === 1 ? 'translation' : 'translations'}, their examples and its custom field values.
        </p>
        {linkedToDeleted.length > 0 && (
          <p>
            The {linkedToDeleted.length === 1 ? 'word' : 'words'} linked to it ({linkedToDeleted.join(', ')}) will lose {linkedToDeleted.length === 1 ? 'its' : 'their'} link.
          </p>
        )}
      </ConfirmDialog>
    </div>
  )
}
