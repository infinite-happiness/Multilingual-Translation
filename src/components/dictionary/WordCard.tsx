import { displayWord, type DictWord } from '../../features/dictionary/types'
import { TrashIcon } from '../TrashIcon'

/** Which of the optional columns are shown. */
export interface VisibleColumns {
  language: boolean
  translations: boolean
  example: boolean
  /** The custom fields that are shown, in column order. */
  fields: string[]
}

interface Props {
  entry: DictWord
  /** Words that are linked to this entry and show it. */
  aliases: string[]
  /** Opens the dialog for editing this entry. */
  onOpen: () => void
  /** Asks to delete this word from the dictionary. */
  onDelete: () => void
  /** The columns that are not hidden. */
  visible: VisibleColumns
  /** Shows all text on several lines instead of cutting each cell off at one line. */
  fullText: boolean
}

/**
 * Joins the filled-in values of the translations on one line. Each value keeps the number of the translation it belongs to,
 * so a gap (a translation without an example) does not shift the numbers of the others.
 */
const numberedList = (values: string[]) =>
  values
    .map((value, index) => ({ value: value.trim(), number: index + 1 }))
    .filter(({ value }) => value)
    .map(({ value, number }) => `${number}. ${value}`)
    .join(' · ')

/**
 * Read-only one-line view of a dictionary entry: word, language, translations in priority order, their examples and the custom fields.
 * From the md breakpoint up the columns share the row and truncate (unless the full text is asked for); on narrow screens they stack and wrap instead.
 * The column widths come from the --word-columns variable that the dictionary view sets, so the header row lines up with the rows.
 */
export function WordCard({ entry, aliases, onOpen, onDelete, visible, fullText }: Props) {
  const translations = numberedList(entry.translations.map((t) => t.text))
  const examples = numberedList(entry.translations.map((t) => t.example))
  // From the md breakpoint up a cell is cut off at one line unless the full text is asked for.
  const truncate = fullText ? '' : 'md:truncate'

  return (
    // The whole row opens the dialog. The word is a real button inside it, so keyboard users can reach it too
    // (its click bubbles up to the row). A click that ends a text selection is ignored so text can still be copied.
    // The right padding keeps the text clear of the delete button.
    <article
      onClick={() => !window.getSelection()?.toString() && onOpen()}
      className={`group relative grid cursor-pointer gap-x-4 gap-y-0.5 rounded-md border border-(--line) bg-(--surface) py-1.5 pr-11 pl-3 hover:border-(--muted) md:grid-cols-(--word-columns) ${fullText ? 'md:items-start' : 'md:items-center'}`}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onDelete()
        }}
        aria-label={`Delete ${displayWord(entry)}`}
        className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-(--muted) opacity-0 group-hover:opacity-100 hover:bg-(--raised) hover:text-(--tone-red) focus-visible:opacity-100 pointer-coarse:opacity-100"
      >
        <TrashIcon />
      </button>

      <h2 className="min-w-0 font-medium">
        {/* The linked words follow the word in a muted color; the title shows the whole text when it is truncated. */}
        <button
          type="button"
          title={aliases.length > 0 ? `${displayWord(entry)}. Linked words: ${aliases.join(', ')}` : displayWord(entry)}
          className={`block w-full break-words rounded-sm text-left group-hover:text-(--accent) focus-visible:outline-2 focus-visible:outline-(--accent) ${truncate}`}
        >
          {displayWord(entry)}
          {aliases.length > 0 && <span className="font-normal text-(--muted)"> · {aliases.join(', ')}</span>}
        </button>
      </h2>

      {/* A cell stays in the row when empty, so the columns of all rows line up; on narrow screens an empty cell is hidden. */}
      {visible.language && (
        <div className="empty:hidden md:empty:block">
          {entry.language && (
            <span className={`inline-block max-w-full rounded-full border border-(--line) px-2 py-0.5 align-middle text-xs text-(--muted) ${fullText ? 'break-words' : 'truncate'}`}>{entry.language}</span>
          )}
        </div>
      )}

      {visible.translations && (
        <p title={translations} className={`min-w-0 break-words text-sm ${truncate}`}>
          {translations || <span className="text-(--muted)">No translations yet.</span>}
        </p>
      )}

      {visible.example && (
        <p title={examples} className={`min-w-0 break-words text-sm text-(--muted) empty:hidden md:empty:block ${truncate}`}>
          {examples}
        </p>
      )}

      {visible.fields.map((field) => {
        const value = (entry.custom[field] ?? '').trim()
        return (
          <p key={field} title={value ? `${field}: ${value}` : undefined} className={`min-w-0 break-words text-sm text-(--muted) empty:hidden md:empty:block ${truncate}`}>
            {/* Stacked on narrow screens there is no header row, so the field name goes in front of the value. */}
            {value && (
              <>
                <span className="md:hidden">{field}: </span>
                {value}
              </>
            )}
          </p>
        )
      })}
    </article>
  )
}
