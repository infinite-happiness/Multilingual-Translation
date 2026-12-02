import { useMemo, useState } from 'react'
import { useStore } from '../../store/useStore'
import { splitPromptWithText } from '../../features/translation/prompts'
import { formatParagraphs } from '../../features/translation/sentences'
import { parseSheetPaste } from '../../features/translation/sheetPaste'
import { useCopy } from '../../lib/useCopy'
import { focusOpenStep } from '../../lib/scroll'

const field = 'w-full rounded-md border border-(--line) bg-(--bg) px-3 py-2 leading-relaxed outline-none focus:border-(--accent)'
const primary = 'rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink) disabled:opacity-40'
const secondary = 'rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted) disabled:opacity-40'

export function PasteStep() {
  const { draft, confirmText, confirmSheet } = useStore()
  const [text, setText] = useState(draft.text)
  const [sheet, setSheet] = useState('')
  const { copy, label } = useCopy<'prompt'>()

  const pasted = useMemo(() => parseSheetPaste(sheet), [sheet])
  const sentenceCount = pasted.paragraphs.reduce((total, paragraph) => total + paragraph.length, 0)
  const translationCount = Object.values(pasted.translations).filter((t) => t.text).length
  const commentCount = Object.values(pasted.translations).filter((t) => t.comment).length
  const completedCount = Object.values(pasted.translations).filter((t) => t.completed).length
  const sheetValid = sentenceCount > 0

  const useText = () => {
    confirmText(text)
    focusOpenStep()
  }
  const useSheet = () => {
    confirmSheet(pasted.paragraphs.map((paragraph) => paragraph.join('\n')).join('\n\n'), formatParagraphs(pasted.paragraphs), pasted.translations)
    focusOpenStep()
  }

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <label htmlFor="text" className="block font-medium">
          Paste normal text
        </label>
        <p className="max-w-prose leading-relaxed text-(--muted)">
          If you're starting a new translation, paste the text here.
        </p>
        <textarea id="text" value={text} onChange={(e) => setText(e.target.value)} rows={4} className={field} />
        <button type="button" onClick={useText} disabled={!text.trim()} className={primary}>
          Use this text
        </button>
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
          You can paste one column with the original language, two columns with the original language and the translation, or up to four columns with a comment and "completed" as well. An empty row ends a paragraph.
        </p>
        <textarea
          id="sheet-text"
          value={sheet}
          onChange={(e) => setSheet(e.target.value)}
          rows={4}
          aria-label="Data from a Google Sheet"
          placeholder="Paste the column or columns from your Google Sheet here"
          className={`${field} placeholder:text-(--muted) placeholder:opacity-60`}
        />
        {sheet.trim() && (
          <>
            {sentenceCount === 0 ? (
              <p className="text-sm text-(--tone-red)">No sentences found in the pasted data.</p>
            ) : (
              <p className="text-sm text-(--muted)">
                {`${sentenceCount} ${sentenceCount === 1 ? 'sentence' : 'sentences'} in ${pasted.paragraphs.length} ${pasted.paragraphs.length === 1 ? 'paragraph' : 'paragraphs'
                  }${translationCount > 0 ? `, ${translationCount} with a translation` : ''}${commentCount > 0 ? `, ${commentCount} with a comment` : ''}${completedCount > 0 ? `, ${completedCount} completed` : ''}.`}
              </p>
            )}
            {sentenceCount > 0 && pasted.columns > 4 && (
              <p className="text-sm text-(--tone-orange)">
                More than four columns were pasted. Only the first four are used: the original, translation, comment and completed.
              </p>
            )}
          </>
        )}
        <button type="button" onClick={useSheet} disabled={!sheetValid} className={primary}>
          Use this sheet data
        </button>
      </section>
    </div>
  )
}
