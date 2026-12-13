import { memo, useEffect, useRef, useState } from 'react'
import { TrashIcon } from '../TrashIcon'
import { CopyIcon } from '../CopyIcon'
import { EditIcon } from '../EditIcon'
import { useCopy } from '../../lib/useCopy'
import { splitWords } from '../../features/translation/words'
import { TranslationProgress } from './TranslationProgress'
import { AddSentenceMenu } from './AddSentenceMenu'
import type { AddWhere } from '../../features/translation/sentences'
import type { Tone } from '../../features/dictionary/tones'

/** What the expanded form needs on top of the sentence itself. */
export interface ExpandedProps {
  translation: string
  completed: boolean
  promptCopied: boolean
  /** The actions take the position of the sentence in the list, starting at 0, like the store actions, so one function serves every sentence. */
  onTranslationChange: (index: number, text: string) => void
  /** Called with the new original sentence when its inline edit is saved. */
  onOriginalChange: (index: number, text: string) => void
  /** Called with the text of the inline edit of the original while it is typed, and with null when the edit ends. */
  onOriginalEdit?: (text: string | null) => void
  onCompletedChange: (index: number, completed: boolean) => void
  /** Called after Enter in the translation of a completed sentence, including the Enter that completed it. */
  onEnterComplete?: (index: number) => void
  comment: string
  onCommentChange: (index: number, comment: string) => void
  /** Takes the number of the sentence, starting at 1, and its text. */
  onCopyPrompt: (number: number, text: string) => void
  onWordClick: (word: string) => void
  /** The color of a word of the original sentence, or null when it has none (it is not in the dictionary or has no language). */
  originalTone: (word: string) => Tone | null
  /** Whether this is the sentence being worked on, which shows the progress in it. */
  active?: boolean
  /** Takes the number of the sentence when one of its fields gets the focus or one of its copy buttons is pressed. */
  onActivate?: (number: number) => void
  /** Called before the sentence is worked on: its prompt or a text of it is copied, its translation is changed or it is completed. */
  onStartSession?: () => void
  /** Adds a sentence next to the sentence at the given position. When it is not given, the sentence has no menu for it. */
  onAdd?: (index: number, where: AddWhere) => void
  /** Whether the sentence is the first one of its paragraph. */
  startsParagraph?: boolean
  /** Makes the sentence at the given position start a paragraph, or joins its paragraph to the previous one; offered in the same menu as adding. */
  onParagraphStart?: (index: number, starts: boolean) => void
  /** Asks to remove the sentence at the given position, which is up to the one that gives it. When it is not given, the sentence has no delete button. */
  onRemove?: (index: number) => void
}

interface Props {
  number: number
  text: string
  /** When given, the sentence is shown expanded: original and translation badges plus actions. */
  expanded?: ExpandedProps
  /** When given, the sentence is not expanded and has a trash button that calls it. */
  onDelete?: () => void
}

const numberBadge = 'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-(--bg) text-xs font-medium tabular-nums text-(--accent)'
const button = 'rounded-md border border-(--line) px-3 py-1.5 text-sm hover:border-(--muted)'
// An icon-only button beside the original sentence or the translation; the translation row has an empty slot of the same size (`iconSlot`) so the copy buttons line up.
const iconButton = 'mt-1 shrink-0 rounded p-1.5 text-(--muted) hover:text-(--text) focus-visible:outline-2 focus-visible:outline-(--accent) disabled:opacity-40 disabled:hover:text-(--muted)'
const iconSlot = 'size-7 shrink-0'
const toneColor = (tone: Tone) => ({ color: `var(--tone-${tone})` })

function SentenceView({ number, text, expanded, onDelete }: Props) {
  // The comment field is shown when the sentence has a comment or the comment button was pressed.
  const [commentOpen, setCommentOpen] = useState(!!expanded?.comment)
  // The text in the inline edit field of the original sentence; null while the original is not being edited.
  const [editing, setEditing] = useState<string | null>(null)
  // Set when Escape ends the edit, so the blur that follows discards the change instead of saving it.
  const discardEdit = useRef(false)
  // Whether the completed sentence was changed or its original opened for editing, which shows a warning.
  const [editedCompleted, setEditedCompleted] = useState(false)
  const { copy, label } = useCopy<'original' | 'translation'>()
  const copied = (key: 'original' | 'translation') => label(key, '') === 'Copied'
  const isExpanded = expanded !== undefined

  // A sentence without an original, such as a sentence that was just added, starts with its original open for typing.
  useEffect(() => {
    if (isExpanded && text === '') setEditing('')
  }, [isExpanded, text])

  if (!expanded) {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-(--line) bg-(--raised) px-3 py-2">
        <span className={numberBadge}>{number}</span>
        <span className="min-w-0 flex-1 break-words leading-relaxed">{text}</span>
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            title="Remove sentence"
            aria-label={`Remove sentence ${number}`}
            className="mt-0.5 shrink-0 rounded p-1 text-(--muted) hover:text-(--tone-red) focus-visible:outline-2 focus-visible:outline-(--accent)"
          >
            <TrashIcon />
          </button>
        )}
      </div>
    )
  }

  const { translation, completed, comment } = expanded
  // The position of the sentence in the list, which the actions of `expanded` take.
  const index = number - 1
  const hasComment = comment.trim() !== ''
  const showComment = commentOpen || hasComment
  // A comment makes the frame and the background reddish, whether or not the sentence is completed.
  const frame = hasComment ? 'border-(--tone-red) bg-(--tone-red)/15' : completed ? 'border-(--accent) bg-(--raised)' : 'border-(--line) bg-(--raised)'

  // Ends the inline edit when the field loses focus. An empty or unchanged value keeps the sentence as it is.
  const finishEdit = () => {
    const next = (editing ?? '').trim()
    if (!discardEdit.current && next && next !== text) expanded.onOriginalChange(index, next)
    discardEdit.current = false
    setEditing(null)
    setEditedCompleted(false)
    expanded.onOriginalEdit?.(null)
  }

  const complete = () => {
    expanded.onStartSession?.()
    setEditedCompleted(false)
    expanded.onCompletedChange(index, true)
  }

  const activate = () => expanded.onActivate?.(number)

  return (
    <div className={`space-y-3 rounded-lg border p-3 ${frame}`}>
      <div className="flex items-start gap-3">
        <span className={numberBadge}>{completed ? '✓' : number}</span>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-start gap-1">
            {editing !== null ? (
              <input
                type="text"
                autoFocus
                value={editing}
                onChange={(e) => {
                  setEditing(e.target.value)
                  expanded.onOriginalEdit?.(e.target.value)
                }}
                onBlur={finishEdit}
                onKeyDown={(e) => {
                  // Enter saves and Escape discards; both end the edit through the blur.
                  if (e.key === 'Escape') {
                    // Keeps Escape from also closing a dialog that holds the sentence.
                    e.preventDefault()
                    discardEdit.current = true
                  }
                  if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur()
                }}
                aria-label={`Original of sentence ${number}`}
                className="min-w-0 flex-1 rounded-md border border-(--line) bg-(--bg) px-3 py-2 leading-relaxed outline-none focus:border-(--accent)"
              />
            ) : (
              <p className="min-w-0 flex-1 break-words rounded-md bg-(--bg) px-3 py-2 leading-relaxed">
                {splitWords(text).map((piece, i) => {
                  if (!piece.word) return piece.text
                  const tone = expanded.originalTone(piece.text)
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => expanded.onWordClick(piece.text)}
                      style={tone ? toneColor(tone) : undefined}
                      className={`rounded-sm hover:bg-(--line) focus-visible:outline-2 focus-visible:outline-(--accent) ${
                        tone ? '' : 'underline decoration-1 decoration-dashed decoration-(--muted)/50 underline-offset-4'
                      }`}
                    >
                      {piece.text}
                    </button>
                  )
                })}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setEditing(text)
                if (completed) setEditedCompleted(true)
              }}
              title="Edit original sentence"
              aria-label={`Edit original of sentence ${number}`}
              className={iconButton}
            >
              <EditIcon />
            </button>
            <button
              type="button"
              onClick={() => {
                expanded.onStartSession?.()
                activate()
                copy('original', text)
              }}
              title="Copy original sentence"
              aria-label={`Copy original of sentence ${number}`}
              className={iconButton}
            >
              <CopyIcon copied={copied('original')} />
            </button>
          </div>
          <div className="flex items-start gap-1">
            <textarea
              id={`translation-${number}`}
              rows={1}
              value={translation}
              onFocus={activate}
              // The warning only applies while the translation is being edited.
              onBlur={() => setEditedCompleted(false)}
              onChange={(e) => {
                // A translation is a single line, so pasted line breaks become spaces.
                const next = e.target.value.replace(/\s*[\r\n]+\s*/g, ' ')
                expanded.onStartSession?.()
                if (completed) {
                  // A sentence without a translation cannot stay completed.
                  const emptied = !next.trim()
                  setEditedCompleted(!emptied)
                  if (emptied) expanded.onCompletedChange(index, false)
                }
                expanded.onTranslationChange(index, next)
              }}
              onKeyDown={(e) => {
                // While an input method is composing a word, Enter belongs to it.
                if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
                e.preventDefault()
                if (!translation.trim()) return
                if (!completed) complete()
                expanded.onEnterComplete?.(index)
              }}
              aria-label={`Translation of sentence ${number}`}
              placeholder="Paste or type the translation"
              className="block min-w-0 flex-1 field-sizing-content resize-none rounded-md border border-(--line) bg-(--bg) px-3 py-2 leading-relaxed text-(--tone-green) outline-none placeholder:text-(--muted) placeholder:opacity-60 focus:border-(--accent)"
            />
            <span className={iconSlot} aria-hidden />
            <button
              type="button"
              disabled={!translation}
              onClick={() => {
                expanded.onStartSession?.()
                activate()
                copy('translation', translation)
              }}
              title="Copy translation"
              aria-label={`Copy translation of sentence ${number}`}
              className={iconButton}
            >
              <CopyIcon copied={copied('translation')} />
            </button>
          </div>
          {completed && editedCompleted && (
            <p role="status" className="text-sm text-(--tone-orange)">
              Editing a completed sentence.
            </p>
          )}
        </div>
      </div>
      {showComment && (
        <label className="block text-sm text-(--muted)">
          Comment
          <textarea
            id={`comment-${number}`}
            value={comment}
            onFocus={activate}
            onChange={(e) => expanded.onCommentChange(index, e.target.value)}
            rows={2}
            placeholder="Write a comment"
            className="mt-1 block w-full field-sizing-content resize-none rounded-md border border-(--line) bg-(--bg) px-3 py-2 leading-relaxed text-(--text) outline-none placeholder:text-(--muted) placeholder:opacity-60 focus:border-(--tone-red)"
          />
        </label>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        {(expanded.onAdd || expanded.onRemove) && (
          <div className="mr-auto flex flex-wrap items-center gap-2">
            {expanded.onAdd && (
              <AddSentenceMenu
                number={number}
                onAdd={(where) => expanded.onAdd?.(index, where)}
                startsParagraph={expanded.startsParagraph}
                onParagraphStart={expanded.onParagraphStart && ((starts) => expanded.onParagraphStart?.(index, starts))}
              />
            )}
            {expanded.onRemove && (
              <button
                type="button"
                onClick={() => expanded.onRemove?.(index)}
                title="Delete sentence"
                aria-label={`Delete sentence ${number}`}
                className="grid size-[34px] place-items-center rounded-md border border-(--line) text-(--muted) hover:border-(--tone-red) hover:text-(--tone-red) focus-visible:outline-2 focus-visible:outline-(--accent)"
              >
                <TrashIcon />
              </button>
            )}
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            expanded.onStartSession?.()
            activate()
            expanded.onCopyPrompt(number, text)
          }}
          className={button}
        >
          {expanded.promptCopied ? 'Copied' : 'Copy prompt'}
        </button>
        {showComment ? (
          <button
            type="button"
            onClick={() => {
              expanded.onCommentChange(index, '')
              setCommentOpen(false)
            }}
            className={button}
          >
            Remove comment
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setCommentOpen(true)
              requestAnimationFrame(() => document.getElementById(`comment-${number}`)?.focus())
            }}
            className={button}
          >
            Add comment
          </button>
        )}
        {completed ? (
          <button
            type="button"
            onClick={() => {
              setEditedCompleted(false)
              expanded.onCompletedChange(index, false)
            }}
            className={button}
          >
            Undo complete
          </button>
        ) : (
          <button
            type="button"
            disabled={!translation.trim()}
            onClick={complete}
            className="rounded-md bg-(--accent) px-3 py-1.5 text-sm font-medium text-(--accent-ink) disabled:opacity-40"
          >
            Complete
          </button>
        )}
      </div>
      {expanded.active && <TranslationProgress number={number} />}
    </div>
  )
}

// A sentence looks the same when its values and its actions are the same. The actions are shared by all sentences, so editing one sentence
// leaves the props of the others unchanged and they are not rendered again, which keeps a text with hundreds of sentences fast.
const sameProps = (before: Props, after: Props) => {
  if (before.number !== after.number || before.text !== after.text || before.onDelete !== after.onDelete) return false
  const a = before.expanded
  const b = after.expanded
  if (!a || !b) return a === b
  return (Object.keys(a) as (keyof ExpandedProps)[]).every((key) => a[key] === b[key])
}

/** A single sentence shown as a badge, the unit the sentence-by-sentence translation works with. */
export const Sentence = memo(SentenceView, sameProps)
