import { useCallback, useMemo, useState } from 'react'
import { useStore, type SentenceItem } from '../../store/useStore'
import { useStepState } from '../../lib/viewState'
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
import { BackupStepButton } from './BackupStepButton'
import { NoLanguageDialog } from '../NoLanguageDialog'
import { BarButton, StepActions } from './StepBar'
import { CheckIcon, CommentIcon, PlayIcon } from './BarIcons'

// The numbers of the sentences that pass the filters, or null when nothing is filtered. The search text is looked for in the original
// sentence, its translation and its comment.
function passingSentences(sentences: SentenceItem[], query: string, commentsOnly: boolean): Set<number> | null {
  const needle = searchKey(query.trim())
  if (!needle && !commentsOnly) return null
  const passing = new Set<number>()
  sentences.forEach(({ original, translation, comment }, i) => {
    if (commentsOnly && !comment?.trim()) return
    if (needle && ![original, translation, comment ?? ''].some((part) => searchKey(part).includes(needle))) return
    passing.add(i + 1)
  })
  return passing
}

export function TranslateStep() {
  const { draft, setTranslation, setCompleted, setComment, setOriginal, confirmTranslate } = useStore()
  const [word, setWord] = useState<string | null>(null)
  const [copied, setCopied] = useState<number | null>(null)
  // Whether the dialog that says no language is chosen is shown.
  const [noLanguage, setNoLanguage] = useState(false)
  // The filters of the sentence list. `visible` holds the numbers of the sentences that pass them (null: all of them). It is worked out
  // when a filter changes and when the step is shown again, not while a sentence is edited, so a sentence does not disappear while you type in it.
  const [query, setQuery] = useStepState('query', '')
  const [commentsOnly, setCommentsOnly] = useStepState('commentsOnly', false)
  const [visible, setVisible] = useState(() => passingSentences(draft.sentences, query, commentsOnly))

  const dictionary = useStore((s) => s.dictionaries[draft.language])
  const tones = useMemo(
    () => languageTones(draft.sourceLanguages, draft.language, Object.values(dictionary?.words ?? {}).map((w) => w.language)),
    [draft.sourceLanguages, draft.language, dictionary],
  )
  // The color of a word comes from the language of its dictionary entry. The function only changes with the dictionary, so the sentences
  // that are not edited get the same function again and are not rendered again.
  const originalTone = useCallback(
    (word: string) => {
      const language = findEntry(dictionary, word)?.language.toLowerCase()
      return language ? (tones[language] ?? null) : null
    },
    [dictionary, tones],
  )
  const paragraphs = originalParagraphs(draft.sentences)
  const starts = paragraphStarts(paragraphs)
  const total = draft.sentences.length
  const completed = draft.sentences.filter((sentence) => sentence.completed).length
  const allCompleted = total > 0 && completed === total

  // Applies the filters.
  const applyFilter = (nextQuery: string, nextCommentsOnly: boolean) => {
    setQuery(nextQuery)
    setCommentsOnly(nextCommentsOnly)
    setVisible(passingSentences(draft.sentences, nextQuery, nextCommentsOnly))
  }

  // Stays the same function while the language and the source languages do, so the sentences are not rendered again when another one is edited.
  const copyPrompt = useCallback(
    async (n: number, sentence: string) => {
      if (!draft.language) {
        setNoLanguage(true)
        return
      }
      if (!(await copyText(sentencePrompt(draft.language, draft.sourceLanguages, sentence)))) return
      setCopied(n)
      window.setTimeout(() => setCopied(null), 2000)
    },
    [draft.language, draft.sourceLanguages],
  )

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
  // Shown under the last sentence once every sentence is completed; the sticky bar has its own button for it.
  const finishButton = (
    <button type="button" onClick={finish} className="rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink)">
      Done - Translation Complete
    </button>
  )

  return (
    <div id="translate-step" className="space-y-4">
      <p className="text-sm leading-relaxed text-(--muted)">
        {completed} of {total} {total === 1 ? 'sentence' : 'sentences'} completed.
        {visible && ` ${visible.size} of ${total} shown.`}
      </p>

      {/* Shown in the sticky bar of the step card, next to its navigation buttons. */}
      <StepActions
        main={
          // Once every sentence is completed, finishing the step takes the place of continuing.
          allCompleted ? (
            <BarButton variant="primary" label="Done - Translation Complete" icon={<CheckIcon />} onClick={finish} />
          ) : (
            <BarButton variant="step" label="Continue translating" icon={<PlayIcon />} onClick={continueTranslating} disabled={!nextToTranslate} />
          )
        }
      >
        <input
          id="sentence-search"
          type="search"
          value={query}
          onChange={(e) => applyFilter(e.target.value, commentsOnly)}
          placeholder="Search sentences"
          aria-label="Search the original sentences, the translations and the comments"
          className="min-w-40 flex-1 rounded-md border border-(--line) bg-(--bg) px-3 py-2 text-sm outline-none focus:border-(--accent) [&::-webkit-search-cancel-button]:cursor-pointer"
        />
        <BarButton variant="step" label="Only sentences with comments" icon={<CommentIcon />} pressed={commentsOnly} onClick={() => applyFilter(query, !commentsOnly)} />
      </StepActions>

      <div>
        <ul className="max-w-prose list-disc space-y-2 pl-5 pb-10 marker:text-(--accent)">
          <li>
            To translate a sentence, press the button <strong>Copy prompt</strong> and paste the prompt into your selected AI for translation.          </li>
          <li>
            Add the translated sentence below the original sentence, and press the <strong>Complete</strong> button when you are done translating the sentence.
          </li>
          <li>Click a word in the original language(s) to add it to a dictionary and glossary. The dictionaries contain all words translated into a language, whereas glossaries only contain words that belong to a translated text or folder. This way you can use the same dictionary for translating many books, and only add the words that belong to a book into its glossary.</li>
          <li>If you want to use less AI (and save credits), only <strong>Copy prompt</strong> for the first sentence in a session. For the next sentence you only need to paste the sentence of the original language, and AI will usually figure out what to do.</li>
        </ul>

        {visible?.size === 0 && <p className="text-sm leading-relaxed text-(--muted)">No sentences match the filters.</p>}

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
                        onTranslationChange: setTranslation,
                        onOriginalChange: setOriginal,
                        onCompletedChange: setCompleted,
                        comment: item.comment ?? '',
                        onCommentChange: setComment,
                        onCopyPrompt: copyPrompt,
                        onWordClick: setWord,
                        originalTone,
                      }}
                    />
                  </li>
                )
              })}
            </Paragraph>
          )
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        {allCompleted && finishButton}
        <BackupStepButton />
      </div>

      <WordDialog word={word} language={draft.language} onClose={() => setWord(null)} />
      <NoLanguageDialog open={noLanguage} onClose={() => setNoLanguage(false)} />
    </div>
  )
}
