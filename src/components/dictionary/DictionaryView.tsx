import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useScrollEdges } from '../../lib/useScrollEdges'
import { useStepState } from '../../lib/viewState'
import { useStore } from '../../store/useStore'
import { entryMatches } from '../../features/dictionary/search'
import { aliasesOf, displayWord, wordKey, type DictWord } from '../../features/dictionary/types'
import { WordCard } from './WordCard'
import { WordDialog } from './WordDialog'
import { DictionaryImportDialog } from './DictionaryImportDialog'
import { ConfirmDialog } from '../ConfirmDialog'
import { DictionaryCopyButton } from '../sheets/DictionaryCopyButton'
import { DictionarySaveButton } from '../sheets/DictionarySaveButton'
import { fieldClass, greenButton, secondaryButton } from './styles'
import { ScrollArrows } from '../ScrollArrows'

/** A small cross that marks a column header as something to click away. */
const CloseIcon = () => (
  <svg viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
)

interface Props {
  language: string
  onBack: () => void
}

/** All words of one language's dictionary, filterable with a search field. */
export function DictionaryView({ language, onBack }: Props) {
  const dictionary = useStore((s) => s.dictionaries[language])
  const [query, setQuery] = useStepState('query', '')
  const [openWord, setOpenWord] = useState<string | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [adding, setAdding] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [wordToDelete, setWordToDelete] = useState<DictWord | null>(null)
  // Languages whose words are hidden. Keeping the hidden ones, not the shown ones, means a language that appears later is shown right away.
  const [hiddenLanguages, setHiddenLanguages] = useStepState('hiddenLanguages', new Set<string>())
  // Keys of the hidden columns, see `columns` below.
  const [hiddenColumns, setHiddenColumns] = useStepState('hiddenColumns', new Set<string>())
  // Whether the cells show all their text on several lines (the default) instead of one cut-off line.
  const [fullText, setFullText] = useStepState('fullText', true)
  const deleteDictionary = useStore((s) => s.deleteDictionary)
  const deleteWord = useStore((s) => s.deleteWord)
  // Whether there are words above or below the visible part, which the lines and the arrows show.
  const root = useRef<HTMLDivElement>(null)
  const edges = useScrollEdges(root)
  // The search field gets the cursor when the dictionary opens, so a word can be searched for right away.
  const searchField = useRef<HTMLInputElement>(null)
  useEffect(() => searchField.current?.focus(), [])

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
  const setColumnHidden = (key: string, hidden: boolean) =>
    setHiddenColumns((current) => {
      const next = new Set(current)
      if (hidden) next.add(key)
      else next.delete(key)
      return next
    })
  // The columns after the word, in display order. A custom field's key has a prefix so it cannot clash with the fixed columns.
  const fields = dictionary?.fields ?? []
  const columns = [
    { key: 'language', label: 'Language', width: '6rem' },
    { key: 'translations', label: 'Translations', width: 'minmax(0,2fr)' },
    { key: 'example', label: 'Example', width: 'minmax(0,2fr)' },
    ...fields.map((field) => ({ key: `field:${field}`, label: field, width: 'minmax(0,1fr)' })),
  ]
  const shownColumns = columns.filter((column) => !hiddenColumns.has(column.key))
  const hiddenColumnList = columns.filter((column) => hiddenColumns.has(column.key))
  // One grid template for the header row and every word row, so their columns line up.
  const gridColumns = ['minmax(8rem,1fr)', ...shownColumns.map((column) => column.width)].join(' ')
  const visibleColumns = {
    language: !hiddenColumns.has('language'),
    translations: !hiddenColumns.has('translations'),
    example: !hiddenColumns.has('example'),
    fields: fields.filter((field) => !hiddenColumns.has(`field:${field}`)),
  }
  const linkedToDeleted = wordToDelete ? aliasesOf(dictionary, wordToDelete) : []

  return (
    <div ref={root} className="mx-auto max-w-5xl" style={{ '--word-columns': gridColumns } as CSSProperties}>
      {/* Stays in view so the search field is reachable while scrolling a long dictionary. Its bottom border is the line that shows there are words above. */}
      <div className={`sticky top-0 z-10 space-y-3 border-b bg-(--bg) pb-3 ${edges.above ? 'border-(--accent)' : 'border-transparent'}`}>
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
            <button type="button" onClick={onBack} className={greenButton}>
              Back to translation
            </button>
          </div>
        </div>
        <input
          ref={searchField}
          id="dictionary-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search the dictionary"
          placeholder="Search words, translations, examples and fields"
          className={fieldClass}
        />
        {/* The text toggle sits at the right of the row. A single language has nothing to choose between, so then only the toggle is shown. */}
        <div className="flex flex-wrap items-start gap-2">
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
          <button
            type="button"
            onClick={() => setFullText((full) => !full)}
            title={fullText ? 'Cut each cell off at one line' : 'Show all text on several lines'}
            className={`ml-auto rounded-full border px-3 py-1 text-sm hover:border-(--accent) ${fullText ? 'border-(--accent)' : 'border-(--line) text-(--muted)'}`}
          >
            {fullText ? 'Truncate text' : 'Show full text'}
          </button>
        </div>
        {/* Hidden columns can be brought back from here. */}
        {hiddenColumnList.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-(--muted)">Hidden columns:</span>
            {hiddenColumnList.map((column) => (
              <button
                key={column.key}
                type="button"
                onClick={() => setColumnHidden(column.key, false)}
                title={`Show the ${column.label} column`}
                className="rounded-full border border-(--line) px-3 py-0.5 text-(--muted) hover:border-(--accent) hover:text-(--accent)"
              >
                + {column.label}
              </button>
            ))}
          </div>
        )}
        {/* Only on wide screens, where the cells share a row. The padding and the transparent border match the word rows below so the columns line up. */}
        {shown.length > 0 && (
          <div className="hidden gap-x-4 border border-transparent pr-11 pl-3 text-xs font-medium text-(--muted) md:grid md:grid-cols-(--word-columns)">
            <span>Word</span>
            {shownColumns.map((column) => (
              <button
                key={column.key}
                type="button"
                onClick={() => setColumnHidden(column.key, true)}
                title={`Hide the ${column.label} column`}
                className="flex min-w-0 items-center justify-between gap-1 rounded-md border border-(--line) px-2 py-0.5 text-left hover:border-(--accent) hover:text-(--accent) focus-visible:outline-2 focus-visible:outline-(--accent)"
              >
                <span className="truncate">{column.label}</span>
                <CloseIcon />
              </button>
            ))}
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
            <WordCard key={entry.word.toLowerCase()} entry={entry} aliases={aliasesOf(dictionary, entry)} onOpen={() => setOpenWord(entry.word)} onDelete={() => setWordToDelete(entry)} visible={visibleColumns} fullText={fullText} />
          ))}
        </div>
      )}

      {/* Sticks to the bottom of the view while there are words below, as the line that shows it. */}
      <div aria-hidden className={`sticky bottom-0 z-10 h-px ${edges.below ? 'bg-(--accent)' : 'bg-transparent'}`} />
      <ScrollArrows above={edges.above} below={edges.below} />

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
