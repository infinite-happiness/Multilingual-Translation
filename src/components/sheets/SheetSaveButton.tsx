import { useState } from 'react'
import { saveTextAs, TSV_FILE } from '../../lib/download'
import { sheetButton } from './styles'

interface Props {
  /** The name suggested when the file is saved. */
  fileName: string
  /** Makes the rows of the TSV file, when the button is clicked. */
  text: () => string
  /** Overrides the default button text. */
  label?: string
  disabled?: boolean
  className?: string
}

/** Saves tab-separated text as a TSV file. */
export function SheetSaveButton({ fileName, text, label = 'Save as TSV', disabled, className = sheetButton }: Props) {
  const [failed, setFailed] = useState(false)

  const save = () => {
    setFailed(false)
    // The browser only opens its file dialog for something the user just did, so the text is made and saved straight in the click.
    saveTextAs(fileName, text(), TSV_FILE).catch(() => setFailed(true))
  }

  return (
    <button type="button" disabled={disabled} onClick={save} className={className}>
      {failed ? 'Could not save the file' : label}
    </button>
  )
}
