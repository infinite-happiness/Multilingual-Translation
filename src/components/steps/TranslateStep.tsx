import { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useStore } from '../../store/useStore'
import { isRevisit, useStepState, ViewKeyContext } from '../../lib/viewState'
import { startSession } from '../../features/translation/sessionClock'
import { nextSentenceToTranslate, originalParagraphs, paragraphStarts, type AddWhere } from '../../features/translation/sentences'
import { passingSentences } from '../../features/translation/search'
import { focusOpenStep, focusTranslation } from '../../lib/scroll'
import { Paragraph } from '../sentences/Paragraph'
import { Sentence } from '../sentences/Sentence'
import { ConfirmDialog } from '../ConfirmDialog'
import { TranslationProgress } from '../sentences/TranslationProgress'
import { useSentenceActions } from '../sentences/useSentenceActions'
import { BackupStepButton } from './BackupStepButton'
import { BarButton, StepActions } from './StepBar'
import { CheckIcon, CommentIcon, PlayIcon } from './BarIcons'
import { OtherResults } from './OtherResults'
import { StepLink } from './StepLink'

// Whether Enter in a translation of a completed sentence moves on to the next sentence, when that one has no translation yet.
const JUMP_TO_NEXT_ON_ENTER = true

export function TranslateStep() {
  const { draft, setTranslation, setCompleted, setComment, setOriginal, addSentence, setParagraphStart, deleteSentence, confirmTranslate } = useStore()
  const { copied, copyPrompt, openWord, originalTone, dialogs } = useSentenceActions()
  // The filters of the sentence list. `visible` holds the numbers of the sentences that pass them (null: all of them). It is worked out
  // when a filter changes and when the step is shown again, not while a sentence is edited, so a sentence does not disappear while you type in it.
  const [query, setQuery] = useStepState('query', '')
  const [commentsOnly, setCommentsOnly] = useStepState('commentsOnly', false)
  // The number of the sentence that was last worked on, which shows the progress in its box.
  const [active, setActive] = useStepState<number | null>('activeSentence', null)
  const visible = useMemo(() => passingSentences(useStore.getState().draft.sentences, query, commentsOnly), [query, commentsOnly])

  // Each sentence box is kept by its position, so when sentences are added or removed the list starts over. Otherwise a box would keep the
  // small state of the sentence that was at its position before, such as an open comment field.
  const [listKey, setListKey] = useState(0)
  const add = useCallback(
    (index: number, where: AddWhere) => {
      addSentence(index, where)
      // The new sentence takes the position of the sentence for "before", and comes right after it for "after". Numbers start at 1.
      setActive(where.endsWith('before') ? index + 1 : index + 2)
      setListKey((key) => key + 1)
    },
    [addSentence, setActive],
  )
  // Moving a paragraph break regroups the sentence boxes, so the list starts over here too.
  const changeParagraphStart = useCallback(
    (index: number, starts: boolean) => {
      setParagraphStart(index, starts)
      setActive(index + 1)
      setListKey((key) => key + 1)
    },
    [setParagraphStart, setActive],
  )
  // The position of the sentence that is asked about before it is deleted, or null when nothing is asked.
  const [pendingDelete, setPendingDelete] = useState<number | null>(null)
  const removeSentence = useCallback(
    (index: number) => {
      deleteSentence(index)
      setListKey((key) => key + 1)
    },
    [deleteSentence],
  )
  // A sentence with a translation or a comment is asked about first, since deleting it loses that work.
  const remove = useCallback(
    (index: number) => {
      const { translation, comment } = useStore.getState().draft.sentences[index]
      if (translation.trim() || comment?.trim()) setPendingDelete(index)
      else removeSentence(index)
    },
    [removeSentence],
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
  }

  // Goes to the shown sentence right after `index` if it has no translation. Otherwise the cursor stays, so the page does not jump.
  const jumpToNext = useCallback(
    (index: number) => {
      const { sentences } = useStore.getState().draft
      const next = sentences.findIndex((_, i) => i > index && (!visible || visible.has(i + 1)))
      if (next !== -1 && !sentences[next].translation.trim()) focusTranslation(next + 1)
    },
    [visible],
  )

  const nextToTranslate = nextSentenceToTranslate(draft.sentences)
  // Goes to the next sentence without a translation. It does not start the session clock.
  const goToNextToTranslate = () => {
    if (!nextToTranslate) return
    // A sentence hidden by a filter is not on the page, so the filters are cleared before going to it.
    if (visible && !visible.has(nextToTranslate)) {
      applyFilter('', false)
      requestAnimationFrame(() => focusTranslation(nextToTranslate))
    } else {
      focusTranslation(nextToTranslate)
    }
  }
  const continueTranslating = () => {
    if (!nextToTranslate) return
    startSession()
    goToNextToTranslate()
  }

  // The first time the translate step of a translation is shown (nothing is remembered for it yet), it goes to the next sentence to
  // translate instead of staying at the top. Two animation frames are waited so that this comes after focusOpenStep, which scrolls a
  // step that has not been shown before to its start. Opening the step is not an action, so the session clock is not started.
  const viewKey = useContext(ViewKeyContext)
  useEffect(() => {
    if (isRevisit()) return
    let inner = 0
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(goToNextToTranslate)
    })
    return () => {
      cancelAnimationFrame(outer)
      cancelAnimationFrame(inner)
    }
  }, [viewKey])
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
      {visible && (
        <p className="text-sm leading-relaxed text-(--muted)">
          {visible.size} of {total} shown.
        </p>
      )}

      <OtherResults query={query} commentsOnly={commentsOnly} />

      {/* Shown in the sticky bar of the step card, next to its navigation buttons. */}
      <StepActions
        main={
          <>
            {/* Once every sentence is completed, finishing the step takes the place of continuing. */}
            {allCompleted ? (
              <BarButton variant="primary" label="Done - Translation Complete" icon={<CheckIcon />} onClick={finish} />
            ) : (
              <BarButton variant="step" label="Continue translating" icon={<PlayIcon />} onClick={continueTranslating} disabled={!nextToTranslate} />
            )}
            <BarButton variant="step" label="Only sentences with comments" icon={<CommentIcon />} pressed={commentsOnly} onClick={() => applyFilter(query, !commentsOnly)} />
          </>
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
      </StepActions>

      <div>
        <ul className="max-w-prose list-disc space-y-2 pl-5 pb-10 marker:text-(--accent)">
          <li>
            To translate a sentence, press the button <strong>Copy prompt</strong> and paste the prompt into your selected AI for translation.          </li>
          <li>
            Add the translated sentence below the original sentence, and press the <strong>Complete</strong> button when you are done translating the sentence.
          </li>
          <li>Click a word in one of the original languages to add it to the dictionary. After doing this the prompt will inform AI about how to translate certain words (which is good when AI keeps translating in unwanted ways).</li>
          <li>For less AI credits, you can often copy the original sentence instead of <strong>Copy prompt</strong>. The first translation in a session should use <strong>Copy prompt</strong>, as well as the first time important words are used in that session. Other times AI usually understands what to do if you only copy the original sentence.</li>
          <li>You can create an automatic glossary for every language you're translating from. The glossary will be created from the dictionary, and you can also automatically create a list of words in English and other languages (for example finding Sanskrit words). This is done in the <StepLink step="final">Final text step</StepLink>.</li>
          <li>The difference between the dictionary and the glossary is that the dictionary contains all words translated into a language, whereas the glossary only contains words that belong to a translated text or folder. This way you can use the same dictionary for translating many books, and only add the words that belong to a book into its glossary.</li>
        </ul>

        {total > 0 && (
          <div className="mb-4">
            <TranslationProgress showCompleted />
          </div>
        )}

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
                  <li key={`${listKey}-${j}`}>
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
                        onEnterComplete: JUMP_TO_NEXT_ON_ENTER ? jumpToNext : undefined,
                        comment: item.comment ?? '',
                        onCommentChange: setComment,
                        onCopyPrompt: copyPrompt,
                        onWordClick: openWord,
                        originalTone,
                        active: active === n,
                        onActivate: setActive,
                        onStartSession: startSession,
                        // Adding a sentence makes no sense while a filter hides some of the sentences.
                        onAdd: visible === null ? add : undefined,
                        startsParagraph: j === 0,
                        onParagraphStart: changeParagraphStart,
                        onRemove: remove,
                      }}
                    />
                  </li>
                )
              })}
            </Paragraph>
          )
        })}

        {/* With no sentence shown, the one above the list is enough. */}
        {total > 0 && visible?.size !== 0 && <TranslationProgress />}
      </div>

      <div className="flex flex-wrap gap-2">
        {allCompleted && finishButton}
        <BackupStepButton />
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={`Delete sentence ${(pendingDelete ?? 0) + 1}?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (pendingDelete !== null) removeSentence(pendingDelete)
          setPendingDelete(null)
        }}
        onClose={() => setPendingDelete(null)}
      >
        <p>The sentence is deleted together with its translation and comment, and the pasted text is rebuilt without it.</p>
      </ConfirmDialog>

      {dialogs}
    </div>
  )
}
