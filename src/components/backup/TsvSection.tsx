import { useState } from 'react'
import { saveTextAs, TSV_FILE } from '../../lib/download'
import { DownloadIcon } from '../ActionIcons'
import { ActionTable, type ActionRow } from './ActionTable'
import { useSheetData } from './useSheetData'

/** The Backup step's tools for saving the translation, glossary and dictionary as TSV files. */
export function TsvSection() {
  const data = useSheetData()
  const [problem, setProblem] = useState('')

  const rows: ActionRow[] = data.map((item) => ({
    id: item.id,
    icon: <DownloadIcon />,
    label: `Save ${item.name} as TSV`,
    description: item.description,
    // The browser only opens its file dialog for something the user just did, so the text is made and saved straight in the click.
    onClick: () => {
      setProblem('')
      saveTextAs(item.fileName, item.text(), TSV_FILE).catch(() => setProblem('The file could not be saved.'))
    },
    disabled: item.disabled,
  }))

  return (
    <section className="space-y-3">
      <h3 className="font-medium">TSV</h3>
      <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
        You can save a TSV file (a plain text file with a tab between the columns) on your computer. If you open the file you can copy-paste the data directly into
        columns of a spreadsheet. An empty row marks the end of each paragraph.
      </p>
      <ActionTable rows={rows} />
      {problem && (
        <p role="alert" className="text-sm text-(--tone-red)">
          {problem}
        </p>
      )}
    </section>
  )
}
