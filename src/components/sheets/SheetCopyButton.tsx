import { useCopy } from '../../lib/useCopy'
import { sheetButton } from './styles'

interface Props {
  /** Makes the text to copy, when the button is clicked. The text is in the format of a TSV file, which a spreadsheet accepts when pasted. */
  text: () => string
  /** Overrides the default button text. */
  label?: string
  disabled?: boolean
  className?: string
}

/** Copies tab-separated text to the clipboard for pasting into a spreadsheet. */
export function SheetCopyButton({ text, label: idleLabel = 'Copy to spreadsheet', disabled, className = sheetButton }: Props) {
  const { copy, label } = useCopy<'sheet'>()

  return (
    <button type="button" disabled={disabled} onClick={() => void copy('sheet', text())} className={className}>
      {label('sheet', idleLabel)}
    </button>
  )
}
