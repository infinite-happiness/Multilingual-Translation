import { useState } from 'react'
import type { DictionaryRowPlan, DictionaryWordPlan } from '../../features/transfer/dictionaryMerge'
import type { DictionaryPlan, ImportPlan } from '../../features/transfer/plan'
import { describeDictionary, dictionariesState, dictionaryState, setDictionaryTake, setLinkTake, setRowTake, setWordTake, wordState } from '../../features/transfer/review'
import { plural } from '../../lib/plural'
import { Checkbox } from './Checkbox'

/** Changes the plan of the import dialog. */
type Change = (change: (plan: ImportPlan) => ImportPlan) => void

const smallButton = 'shrink-0 rounded-md px-2 py-1 text-xs text-(--muted) hover:bg-(--raised) hover:text-(--text)'

const rowLabel = (row: DictionaryRowPlan) => row.row.text.trim() || '(no translation)'
const rowExamples = (row: DictionaryRowPlan) =>
  [row.row.exampleOriginal, row.row.exampleTranslated]
    .filter((example) => example.trim())
    .join(' → ') || undefined

interface WordRowProps {
  language: string
  word: DictionaryWordPlan
  showRows: boolean
  onToggleRows: (() => void) | undefined
  onChange: Change
}

function WordRow({ language, word, showRows, onToggleRows, onChange }: WordRowProps) {
  const state = wordState(word)
  const detail = word.isNew ? `New word, ${plural(word.rows.length, 'row', 'rows')}` : `Word in the dictionary, ${plural(word.rows.length, 'new row', 'new rows')}`
  return (
    <li>
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1">
          <Checkbox state={state} label={word.word} detail={detail} onChange={() => onChange((plan) => setWordTake(plan, language, word.key, state !== 'all'))} />
        </div>
        {onToggleRows && word.rows.length > 0 && (
          <button type="button" aria-expanded={showRows} onClick={onToggleRows} className={smallButton}>
            {showRows ? 'Hide rows' : 'Show rows'}
          </button>
        )}
      </div>
      {showRows && word.rows.length > 0 && (
        <ul className="ml-6 border-l border-(--line) pl-2">
          {word.rows.map((row, index) => (
            <li key={index}>
              <Checkbox
                state={row.take ? 'all' : 'none'}
                label={rowLabel(row)}
                detail={rowExamples(row)}
                disabled={word.isNew && !word.take}
                onChange={() => onChange((plan) => setRowTake(plan, language, word.key, index, !row.take))}
              />
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

function DictionarySection({ dictionary, onChange }: { dictionary: DictionaryPlan; onChange: Change }) {
  const language = dictionary.fileLanguage
  const state = dictionaryState(dictionary)
  // The words are only put on the page once the dictionary is opened, since a dictionary can have thousands of them.
  const [expanded, setExpanded] = useState(false)
  const [allRows, setAllRows] = useState(false)
  const [openWords, setOpenWords] = useState<Set<string>>(() => new Set())

  const toggleWord = (key: string) =>
    setOpenWords((current) => {
      const next = new Set(current)
      if (!next.delete(key)) next.add(key)
      return next
    })

  return (
    <li>
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1">
          <Checkbox
            state={state}
            label={language}
            detail={describeDictionary(dictionary)}
            strong
            onChange={() => onChange((plan) => setDictionaryTake(plan, language, state !== 'all'))}
          />
        </div>
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className={smallButton}>
          {expanded ? 'Hide words' : 'Show words'}
        </button>
      </div>

      {expanded && (
        <div className="ml-4 space-y-2 border-l border-(--line) pl-2">
          <label className="flex items-center gap-2 px-2 py-1 text-xs text-(--muted)">
            <input type="checkbox" checked={allRows} onChange={(e) => setAllRows(e.target.checked)} className="size-4 accent-(--accent)" />
            Show the translation rows of every word
          </label>
          <ul>
            {dictionary.words.map((word) => (
              <WordRow
                key={word.key}
                language={language}
                word={word}
                showRows={allRows || openWords.has(word.key)}
                onToggleRows={allRows ? undefined : () => toggleWord(word.key)}
                onChange={onChange}
              />
            ))}
          </ul>
          {dictionary.links.length > 0 && (
            <div>
              <h4 className="px-2 text-xs font-medium text-(--muted)">Links between words</h4>
              <ul>
                {dictionary.links.map((link) => (
                  <li key={link.alias}>
                    <Checkbox
                      state={link.take ? 'all' : 'none'}
                      label={`${link.alias} → ${link.target}`}
                      onChange={() => onChange((plan) => setLinkTake(plan, language, link.alias, !link.take))}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </li>
  )
}

interface Props {
  /** The dictionaries that have something to import. */
  dictionaries: DictionaryPlan[]
  onChange: Change
}

/** The words, translation rows and links that a file would add to dictionaries, each with a checkbox. */
export function DictionaryImportList({ dictionaries, onChange }: Props) {
  const state = dictionariesState(dictionaries)
  return (
    <section aria-label="Dictionaries" className="space-y-1">
      <h3 className="mb-1 text-sm font-medium text-(--muted)">Dictionaries</h3>
      <Checkbox state={state} label="All dictionaries" strong onChange={() => onChange((plan) => setDictionaryTake(plan, null, state !== 'all'))} />
      <ul className="space-y-1">
        {dictionaries.map((dictionary) => (
          <DictionarySection key={dictionary.fileLanguage} dictionary={dictionary} onChange={onChange} />
        ))}
      </ul>
    </section>
  )
}
