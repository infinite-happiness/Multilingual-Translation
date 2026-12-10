import { useMemo, useState } from 'react'
import { useStore } from '../../store/useStore'
import { splitPromptWithText } from '../../features/translation/prompts'
import { originalParagraphs, splitParagraphs } from '../../features/translation/sentences'
import { parseSheetPaste } from '../../features/translation/sheetPaste'
import { matchTranslation } from '../../features/translation/translationPaste'
import { useCopy } from '../../lib/useCopy'
import { useStepState } from '../../lib/viewState'
import { focusOpenStep } from '../../lib/scroll'
import { ConfirmDialog } from '../ConfirmDialog'

const field = 'w-full rounded-md border border-(--line) bg-(--bg) px-3 py-2 leading-relaxed outline-none focus:border-(--accent)'
const primary = 'rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink) disabled:opacity-40'
const secondary = 'rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted) disabled:opacity-40'

/** How many mismatching paragraphs are described in detail before the rest is summarized. */
const MAX_LISTED_MISMATCHES = 3

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

export function PasteStep() {
  const { draft, confirmText, confirmSheet, saveText, clearTranslations } = useStore()
  const [text, setText] = useStepState('text', draft.text, draft.text)
  const [translation, setTranslation] = useStepState('translation', '')
  const [clearing, setClearing] = useState(false)
  const [sheet, setSheet] = useStepState('sheet', '')
  const { copy, label } = useCopy<'prompt'>()

  const pasted = useMemo(() => parseSheetPaste(sheet), [sheet])
  const sentenceCount = pasted.sentences.length
  const paragraphCount = pasted.sentences.filter((sentence) => sentence.paragraphEnd).length
  const translationCount = pasted.sentences.filter((sentence) => sentence.translation).length
  const commentCount = pasted.sentences.filter((sentence) => sentence.comment).length
  const completedCount = pasted.sentences.filter((sentence) => sentence.completed).length
  const sheetValid = sentenceCount > 0

  const hasTranslations = draft.sentences.some((sentence) => sentence.translation.trim())
  // The paragraphs the translation is matched to: the existing sentence list when the text is unchanged, as confirmText keeps it.
  const target = useMemo(
    () => (text === draft.text && draft.sentences.length > 0 ? originalParagraphs(draft.sentences) : splitParagraphs(text)),
    [text, draft.text, draft.sentences],
  )
  const match = useMemo(
    () => (translation.trim() && !hasTranslations ? matchTranslation(target, splitParagraphs(translation)) : null),
    [translation, hasTranslations, target],
  )
  const importCount = match ? match.translations.filter(Boolean).length : 0

  // What was pasted has been taken over once it is used, so the fields for it are emptied.
  const clearPasted = () => {
    setTranslation('')
    setSheet('')
  }
  const useText = (withTranslation: boolean) => {
    confirmText(text, withTranslation && match ? match.translations : undefined)
    clearPasted()
    focusOpenStep()
  }
  const useSheet = () => {
    confirmSheet(originalParagraphs(pasted.sentences).map((paragraph) => paragraph.join('\n')).join('\n\n'), pasted.sentences)
    clearPasted()
    focusOpenStep()
  }
  const deleteTranslations = () => {
    clearTranslations()
    setClearing(false)
  }

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <label htmlFor="text" className="block font-medium">
          Paste normal text
        </label>
        <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
          Paste normal text here (from a PDF, website, text document, etc.). Do not paste spreadsheet data here.
        </p>
        <textarea id="text" value={text} onChange={(e) => setText(e.target.value)} onBlur={() => saveText(text)} rows={4} className={field} />

        <label htmlFor="translation" className="block pt-2 font-medium">
          Paste an existing translation (optional)
        </label>
        <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
          If the text is already translated, completely or partly, paste the translation here. It is matched to the text above, paragraph by paragraph.
        </p>
        <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
          Do not paste spreadsheet data here.
        </p>
        {hasTranslations && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="max-w-prose text-sm text-(--muted)">A translation already exists for this text. Delete it to paste a new one:</p>
            <button type="button" onClick={() => setClearing(true)} className={secondary}>
              Delete existing translations
            </button>
          </div>
        )}
        <textarea
          id="translation"
          value={translation}
          onChange={(e) => setTranslation(e.target.value)}
          disabled={hasTranslations || !text.trim()}
          rows={4}
          placeholder={text.trim() ? 'Paste the translation here' : 'Paste the text above first'}
          className={`${field} placeholder:text-(--muted) placeholder:opacity-60 disabled:opacity-40`}
        />
        {match && (
          <div className="max-w-prose space-y-1 text-sm">
            {importCount === 0 ? (
              <p className="text-(--tone-red)">
                {target.length === 0
                  ? 'There is no text to match the translation to.'
                  : 'No paragraph of the translation could be matched to the text above.'}
              </p>
            ) : (
              <p className="text-(--muted)">
                {plural(match.matched, 'paragraph', 'paragraphs')} of {target.length} will get a translation ({plural(importCount, 'sentence', 'sentences')}).
                {match.pastedParagraphs < target.length && ' The remaining paragraphs stay untranslated.'}
              </p>
            )}
            {match.mismatches.slice(0, MAX_LISTED_MISMATCHES).map((m) => (
              <p key={m.paragraph} className="text-(--tone-orange)">
                Paragraph {m.paragraph} does not match: the text has {plural(m.originalSentences, 'sentence', 'sentences')}, but the translation has {m.translationSentences}.
                The text starts with “{m.originalStart}” and the translation with “{m.translationStart}”.
              </p>
            ))}
            {match.mismatches.length > MAX_LISTED_MISMATCHES && (
              <p className="text-(--tone-orange)">
                And {plural(match.mismatches.length - MAX_LISTED_MISMATCHES, 'more paragraph', 'more paragraphs')} that do not match.
              </p>
            )}
            {match.mismatches.length > 0 && (
              <p className="text-(--muted)">
                Paragraphs that do not match are left untranslated. To import none of the translation, use the second button below.
              </p>
            )}
            {match.extraParagraphs > 0 && (
              <p className="text-(--tone-orange)">
                The translation has {plural(match.extraParagraphs, 'paragraph', 'paragraphs')} more than the text; they are ignored.
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => useText(true)} disabled={!text.trim()} className={primary}>
            {importCount > 0 ? 'Use this text and the translation' : 'Use this text'}
          </button>
          {match && match.mismatches.length > 0 && (
            <button type="button" onClick={() => useText(false)} disabled={!text.trim()} className={secondary}>
              Use this text without the translation
            </button>
          )}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-medium">Paste from AI or spreadsheet</h3>
        <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
          If you already have the sentences in a spreadsheet, you can copy the data and paste it below.
        </p>
        <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
          If this tool failed to split the sentences correctly, you can also use AI with this prompt:
        </p>
        <button
          type="button"
          onClick={() => copy('prompt', splitPromptWithText(text))}
          disabled={!text.trim()}
          className={secondary}
        >
          {label('prompt', 'Use AI: copy this prompt into AI, and afterwards paste the results below')}
        </button>

        <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
          You can paste one column with the original language, two columns with the original language and the translation, or up to four columns with a comment and "completed" column as well. An empty row ends a paragraph.
        </p>
        <textarea
          id="sheet-text"
          value={sheet}
          onChange={(e) => setSheet(e.target.value)}
          rows={4}
          aria-label="Data from a spreadsheet"
          placeholder="Paste the column or columns from your spreadsheet here"
          className={`${field} placeholder:text-(--muted) placeholder:opacity-60`}
        />
        {sheet.trim() && (
          <>
            {sentenceCount === 0 ? (
              <p className="text-sm text-(--tone-red)">No sentences found in the pasted data.</p>
            ) : (
              <p className="max-w-prose text-sm text-(--muted)">
                {`${sentenceCount} ${sentenceCount === 1 ? 'sentence' : 'sentences'} in ${paragraphCount} ${paragraphCount === 1 ? 'paragraph' : 'paragraphs'
                  }${translationCount > 0 ? `, ${translationCount} with a translation` : ''}${commentCount > 0 ? `, ${commentCount} with a comment` : ''}${completedCount > 0 ? `, ${completedCount} completed` : ''}.`}
              </p>
            )}
            {sentenceCount > 0 && pasted.columns > 4 && (
              <p className="max-w-prose text-sm text-(--tone-orange)">
                More than four columns were pasted. Only the first four are used: the original, translation, comment and completed.
              </p>
            )}
          </>
        )}
        <button type="button" onClick={useSheet} disabled={!sheetValid} className={primary}>
          Use this spreadsheet data
        </button>
      </section>

      <ConfirmDialog open={clearing} title="Delete existing translations?" confirmLabel="Delete" onConfirm={deleteTranslations} onClose={() => setClearing(false)}>
        <p>Are you sure you want to delete all translations of this text? This cannot be undone.</p>
      </ConfirmDialog>
    </div>
  )
}
