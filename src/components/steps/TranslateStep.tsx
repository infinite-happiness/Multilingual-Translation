import { useMemo, useState } from 'react'
import { useStore } from '../../store/useStore'
import { nextSentenceToTranslate, originalParagraphs, paragraphStarts } from '../../features/translation/sentences'
import { sentencePrompt } from '../../features/translation/prompts'
import { searchKey } from '../../features/translation/search'
import { languageTones } from '../../features/dictionary/tones'
import { findEntry } from '../../features/dictionary/types'
import { copyText } from '../../lib/clipboard'
import { focusOpenStep, focusTranslation } from '../../lib/scroll'
import { Paragraph } from '../sentences/Paragraph'
import { Sentence } from '../sentences/Sentence'
import { WordDialog } from '../dictionary/WordDialog'
import { NoLanguageDialog } from '../NoLanguageDialog'
import { StepActions } from './StepBar'

export function TranslateStep() {
  const { draft, setTranslation, setCompleted, setComment, setOriginal, openStep, confirmTranslate } = useStore()
  const [word, setWord] = useState<string | null>(null)
  const [copied, setCopied] = useState<number | null>(null)
  // Whether the dialog that says no language is chosen is shown.
  const [noLanguage, setNoLanguage] = useState(false)
  // The filters of the sentence list. `visible` holds the numbers of the sentences that pass them (null: all of them). It is worked out
  // when a filter changes and not while a sentence is edited, so a sentence does not disappear while you type in it.
  const [query, setQuery] = useState('')
  const [commentsOnly, setCommentsOnly] = useState(false)
  const [visible, setVisible] = useState<Set<number> | null>(null)

  const dictionary = useStore((s) => s.dictionaries[draft.language])
  const tones = useMemo(
    () => languageTones(draft.sourceLanguages, draft.language, Object.values(dictionary?.words ?? {}).map((w) => w.language)),
    [draft.sourceLanguages, draft.language, dictionary],
  )
  const untranslated = new Set(draft.sourceLanguages.filter((s) => !s.translate).map((s) => s.name.toLowerCase()))
  // The color of a word comes from the language of its dictionary entry. Inside a translation only the languages that are
  // kept untranslated are colored, so the rest of the translation stays blue.
  const toneOf = (word: string, onlyUntranslated: boolean) => {
    const language = findEntry(dictionary, word)?.language.toLowerCase()
    if (!language || (onlyUntranslated && !untranslated.has(language))) return null
    return tones[language] ?? null
  }
  const paragraphs = originalParagraphs(draft.sentences)
  const starts = paragraphStarts(paragraphs)
  const total = draft.sentences.length
  const completed = draft.sentences.filter((sentence) => sentence.completed).length
  const allCompleted = total > 0 && completed === total

  // Applies the filters: the search text is looked for in the original sentence, its translation and its comment.
  const applyFilter = (nextQuery: string, nextCommentsOnly: boolean) => {
    setQuery(nextQuery)
    setCommentsOnly(nextCommentsOnly)
    const needle = searchKey(nextQuery.trim())
    if (!needle && !nextCommentsOnly) {
      setVisible(null)
      return
    }
    const passing = new Set<number>()
    draft.sentences.forEach(({ original, translation, comment }, i) => {
      if (nextCommentsOnly && !comment?.trim()) return
      if (needle && ![original, translation, comment ?? ''].some((part) => searchKey(part).includes(needle))) return
      passing.add(i + 1)
    })
    setVisible(passing)
  }

  const copyPrompt = async (n: number, sentence: string) => {
    if (!draft.language) {
      setNoLanguage(true)
      return
    }
    if (!(await copyText(sentencePrompt(draft.language, draft.sourceLanguages, sentence)))) return
    setCopied(n)
    window.setTimeout(() => setCopied(null), 2000)
  }
  // Opens the Languages step, which is the one that has to be filled in.
  const chooseLanguage = () => {
    setNoLanguage(false)
    openStep('language')
    focusOpenStep()
  }

  const nextToTranslate = nextSentenceToTranslate(draft.sentences)
  const continueTranslating = () => {
    if (!nextToTranslate) return
    // A sentence hidden by a filter is not on the page, so the filters are cleared before going to it.
    if (visible && !visible.has(nextToTranslate)) {
      applyFilter('', false)
      requestAnimationFrame(() => focusTranslation(nextToTranslate))
    } else {
      focusTranslation(nextToTranslate)
    }
  }
  const finish = () => {
    confirmTranslate()
    focusOpenStep()
  }
  // Shown in the sticky bar, and again under the last sentence, once every sentence is completed.
  const finishButton = (
    <button type="button" onClick={finish} className="rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink)">
      Done - Translation Complete
    </button>
  )

  const secondary = 'rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted)'

  return (
    <div id="translate-step" className="space-y-4">
      <p className="text-sm text-(--muted)">
        {completed} of {total} {total === 1 ? 'sentence' : 'sentences'} completed.
        {visible && ` ${visible.size} of ${total} shown.`}
      </p>

      {/* Shown in the sticky bar of the step card, next to its navigation buttons. */}
      <StepActions>
        {/* Once every sentence is completed, finishing the step takes the place of continuing. */}
        {allCompleted ? (
          finishButton
        ) : (
          <button type="button" onClick={continueTranslating} disabled={!nextToTranslate} className={`${secondary} disabled:opacity-40`}>
            Continue translating
          </button>
        )}
        <input
          type="search"
          value={query}
          onChange={(e) => applyFilter(e.target.value, commentsOnly)}
          placeholder="Search sentences"
          aria-label="Search the original sentences, the translations and the comments"
          className="min-w-40 flex-1 rounded-md border border-(--line) bg-(--bg) px-3 py-2 text-sm outline-none focus:border-(--accent) [&::-webkit-search-cancel-button]:cursor-pointer"
        />
        <button
          type="button"
          aria-pressed={commentsOnly}
          onClick={() => applyFilter(query, !commentsOnly)}
          className={commentsOnly ? 'rounded-md border border-(--tone-red) bg-(--tone-red)/15 px-4 py-2 text-sm' : secondary}
        >
          Only sentences with comments
        </button>
      </StepActions>

      <div>
        <ul className="max-w-prose list-disc space-y-2 pl-5 pb-10 marker:text-(--accent)">
          <li>
            To translate a sentence, press the button <strong>Copy prompt</strong> and paste the prompt into your selected AI for translation.          </li>
          <li>
            Add the translated sentence below the original sentence, and press the <strong>Complete</strong> button when you are done translating the sentence.
          </li>
          <li>Click a word in the original language(s) to add it to a dictionary and glossary. The dictionaries contain all words translated into a language, whereas glossaries only contain words that belong to a translated text or folder. This way you can user the same dictionary for translating many books, and only add the words that belong to a book to its glossary.</li>
          <li>If you want to use less AI (and save credits), only <strong>Copy prompt</strong> for the first sentence in a session. For the next sentence you only need to paste the sentence, and AI will usually figure out what to do.</li>
        </ul>

        {visible?.size === 0 && <p className="text-sm text-(--muted)">No sentences match the filters.</p>}

        {paragraphs.map((paragraph, i) => {
          // A paragraph without any sentence that passes the filters is left out.
          if (visible && !paragraph.some((_, j) => visible.has(starts[i] + j + 1))) return null
          return (
            <Paragraph key={i} index={i + 1} total={paragraphs.length} firstSentence={starts[i] + 1} sentenceCount={paragraph.length} totalSentences={total}>
              {paragraph.map((sentence, j) => {
                // The number shown for a sentence is its position in the list plus one.
                const n = starts[i] + j + 1
                if (visible && !visible.has(n)) return null
                const item = draft.sentences[n - 1]
                return (
                  <li key={j}>
                    <Sentence
                      number={n}
                      text={sentence}
                      expanded={{
                        translation: item.translation,
                        completed: item.completed,
                        promptCopied: copied === n,
                        onTranslationChange: (text) => setTranslation(n - 1, text),
                        onOriginalChange: (text) => setOriginal(n - 1, text),
                        onCompletedChange: (value) => setCompleted(n - 1, value),
                        comment: item.comment ?? '',
                        onCommentChange: (text) => setComment(n - 1, text),
                        onCopyPrompt: () => copyPrompt(n, sentence),
                        onWordClick: setWord,
                        originalTone: (word) => toneOf(word, false),
                        translationTone: (word) => toneOf(word, true),
                      }}
                    />
                  </li>
                )
              })}
            </Paragraph>
          )
        })}
      </div>

      {allCompleted && finishButton}

      <WordDialog word={word} language={draft.language} onClose={() => setWord(null)} />
      <NoLanguageDialog open={noLanguage} onChoose={chooseLanguage} onClose={() => setNoLanguage(false)} />
    </div>
  )
}
