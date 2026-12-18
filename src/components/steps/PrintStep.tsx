import { useStore } from '../../store/useStore'
import { printConflicts } from '../../features/translation/folderSharing'
import { chapterKey, MARGIN_FIELDS, originalKey, PAPER_SIZES, PRINT_SCOPES, printRows, type PaperId, type PrintRow } from '../../features/translation/print'
import type { CheckState } from '../../features/transfer/selection'
import { Collapsible } from '../backup/Collapsible'
import { Checkbox } from '../transfer/Checkbox'
import { field } from './fieldStyles'
import { MillimetreField } from './MillimetreField'
import { ShareWithFolder } from './ShareWithFolder'

const toggled = (list: string[], key: string): string[] => (list.includes(key) ? list.filter((item) => item !== key) : [...list, key])

const arrowButton = 'size-8 shrink-0 rounded-md border border-(--line) text-xs hover:border-(--muted) disabled:pointer-events-none disabled:opacity-30'

/** Where the translations are prepared as a document for printing. Every change is saved as it is made. */
export function PrintStep() {
  const { draft, history, setPrint, setUseFolderPrint } = useStore()
  const { folder, print, useFolderPrint } = draft
  // A translation without a folder can only be printed on its own.
  const scope = folder ? print.scope : 'translation'
  const chapters = history.filter((h) => (folder ? h.folder === folder : h.id === draft.id))
  const rows = printRows(print, chapters)

  // With only this translation, the other chapters and the glossaries of languages it does not have are not listed.
  const ownRows = new Set([
    'publishing',
    'notes',
    'contents',
    chapterKey(draft.id),
    originalKey(draft.id),
    ...draft.sourceLanguages.map(({ name }) => `glossary:${name.toLowerCase()}`),
  ])
  const inScope = scope === 'folder' ? rows : rows.filter((row) => ownRows.has(row.key))
  const translationRows = inScope.filter((row) => row.kind === 'chapter')
  const originalRows = inScope.filter((row) => row.kind === 'original')
  const shown = inScope.filter((row) => print.originals || row.kind !== 'original')

  const stateOf = (list: PrintRow[]): CheckState => {
    const left = list.filter((row) => print.excluded.includes(row.key)).length
    return left === 0 ? 'all' : left === list.length ? 'none' : 'some'
  }
  const translationState = stateOf(translationRows)
  const originalState = print.originals ? stateOf(originalRows) : 'none'

  // The excluded keys without those of the given rows, which ticks them.
  const ticking = (list: PrintRow[]) => print.excluded.filter((key) => !list.some((row) => row.key === key))

  const toggleTranslations = () =>
    setPrint({
      ...print,
      excluded: translationState === 'all' ? [...print.excluded, ...translationRows.map((row) => row.key)] : ticking(translationRows),
    })

  const toggleOriginals = () => setPrint({ ...print, originals: originalState !== 'all', excluded: ticking(originalRows) })

  const toggleRow = (row: PrintRow) => {
    if (row.kind === 'notes') return setPrint({ ...print, notes: !print.notes })
    const excluded = toggled(print.excluded, row.key)
    // Leaving out the last original is the same as unticking Originals.
    const noOriginals = row.kind === 'original' && originalRows.every((original) => excluded.includes(original.key))
    setPrint(noOriginals ? { ...print, originals: false, excluded: ticking(originalRows) } : { ...print, excluded })
  }

  // Swaps a row with the shown row above (-1) or below (1) it, so the rows that are not shown keep their places.
  const move = (index: number, offset: -1 | 1) => {
    const order = rows.map((row) => row.key)
    const from = order.indexOf(shown[index].key)
    const to = order.indexOf(shown[index + offset].key)
    ;[order[from], order[to]] = [order[to], order[from]]
    // Originals that are left out and have no chosen place are not given one, so they follow their chapters.
    const unplaced = new Set(rows.filter((row) => row.kind === 'original' && !print.originals && !print.order.includes(row.key)).map((row) => row.key))
    setPrint({ ...print, order: order.filter((key) => !unplaced.has(key)) })
  }

  // A preset fills in its width and height; a custom size keeps the ones that are there.
  const choosePaper = (id: PaperId) => setPrint({ ...print, paper: id, ...PAPER_SIZES.find((paper) => paper.id === id)?.size })

  const rowItem = (row: PrintRow, index: number) => {
    // The publishing notes have a setting of their own instead of being listed in the excluded keys.
    const included = row.kind === 'notes' ? print.notes : !print.excluded.includes(row.key)
    return (
      <li key={row.key} className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <Checkbox state={included ? 'all' : 'none'} label={row.label} onChange={() => toggleRow(row)} />
        </div>
        {row.kind === 'chapter' && (
          <Checkbox
            state={print.uncommented.includes(row.key) ? 'none' : 'all'}
            label="Comments"
            disabled={!included}
            onChange={() => setPrint({ ...print, uncommented: toggled(print.uncommented, row.key) })}
          />
        )}
        {row.kind === 'notes' && (
          <Checkbox
            state={print.markdownNotes ? 'all' : 'none'}
            label="Convert from Markdown"
            disabled={!included}
            onChange={() => setPrint({ ...print, markdownNotes: !print.markdownNotes })}
          />
        )}
        <button type="button" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move ${row.label} up`} className={arrowButton}>
          ▲
        </button>
        <button type="button" disabled={index === shown.length - 1} onClick={() => move(index, 1)} aria-label={`Move ${row.label} down`} className={arrowButton}>
          ▼
        </button>
      </li>
    )
  }

  // The steps of the form, numbered by their order in this list.
  const printSteps = [
    {
      title: 'Contents',
      content: (
        <div className="max-w-prose space-y-4">
          <fieldset className="space-y-2 text-sm">
            <legend className="sr-only">Texts in the document</legend>
            {PRINT_SCOPES.map((option) => (
              <label key={option.scope} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="print-scope"
                  checked={scope === option.scope}
                  disabled={!folder && option.scope === 'folder'}
                  onChange={() => setPrint({ ...print, scope: option.scope })}
                  className="size-4 accent-(--accent)"
                />
                {option.label}
              </label>
            ))}
            {!folder && <p className="text-(--muted)">This translation is not in a folder.</p>}
          </fieldset>
          <div className="border-t border-(--line) pt-3">
            <Checkbox state={translationState} label="Translation" onChange={toggleTranslations} />
            <Checkbox state={originalState} label="Originals" onChange={toggleOriginals} />
          </div>
          <ul className="space-y-1 border-t border-(--line) pt-3">{shown.map(rowItem)}</ul>
        </div>
      ),
    },
    {
      title: 'Paper',
      content: (
        <div className="max-w-prose space-y-4">
          <label className="block text-sm">
            Paper size
            <select value={print.paper} onChange={(event) => choosePaper(event.target.value as PaperId)} className={`${field} mt-1`}>
              {PAPER_SIZES.map((paper) => (
                <option key={paper.id} value={paper.id}>
                  {paper.label}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <MillimetreField label="Width" value={print.width} min={1} onChange={(width) => setPrint({ ...print, paper: 'custom', width })} />
            <MillimetreField label="Height" value={print.height} min={1} onChange={(height) => setPrint({ ...print, paper: 'custom', height })} />
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Margins</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {MARGIN_FIELDS.map(({ key, label }) => (
                <MillimetreField
                  key={key}
                  label={label}
                  value={print.margins[key]}
                  min={0}
                  onChange={(length) => setPrint({ ...print, margins: { ...print.margins, [key]: length } })}
                />
              ))}
            </div>
            <p className="mt-2 text-sm text-(--muted)">The inside margin is the one at the binding.</p>
          </fieldset>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      <p className="max-w-prose text-sm leading-relaxed text-(--tone-orange)">This step is under development. Nothing can be done in it right now.</p>
      {folder && (
        <ShareWithFolder
          label="Use for the whole folder"
          hint="Every translation in the folder uses these print settings."
          checked={useFolderPrint}
          onChange={setUseFolderPrint}
          conflicts={useFolderPrint ? [] : printConflicts(history, draft)}
          step="print"
        />
      )}

      {printSteps.map((step, index) => (
        <Collapsible key={step.title} title={`Step ${index + 1}: ${step.title}`}>
          {step.content}
        </Collapsible>
      ))}
    </div>
  )
}
