import { useCopy } from '../../lib/useCopy'
import { CopyIcon } from '../CopyIcon'
import { ActionTable, type ActionRow } from './ActionTable'
import { GoogleSheetGuides } from './GoogleSheetGuides'
import { useSheetData } from './useSheetData'

/** The Backup step's tools for copying the translation, glossary and dictionary to the clipboard for pasting into a spreadsheet. */
export function SpreadsheetSection() {
  const data = useSheetData()
  const { copy, label } = useCopy<string>()

  const rows: ActionRow[] = data.map((item) => ({
    id: item.id,
    icon: <CopyIcon />,
    label: label(item.id, `Copy ${item.name} to spreadsheet`),
    description: item.description,
    onClick: () => void copy(item.id, item.text()),
    disabled: item.disabled,
  }))

  return (
    <section className="space-y-3">
      <h3 className="font-medium">Spreadsheet</h3>
      <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
        Copy the data for directly pasting into columns of a spreadsheet. An empty row marks the end of each paragraph.
      </p>
      <ActionTable rows={rows} />
      <GoogleSheetGuides />
    </section>
  )
}
