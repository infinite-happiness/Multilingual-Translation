import { useMemo, useState } from 'react'
import { applyImport } from '../../features/transfer/apply'
import type { ExportFile } from '../../features/transfer/format'
import { orderEffects, type ImportOrder } from '../../features/transfer/order'
import { hasIssues, type ImportIssues } from '../../features/transfer/parse'
import { planImport, selectAllInFile, unresolvedCount } from '../../features/transfer/plan'
import { dictionaryTotals, importView, needsReview, restrictPlan, summarize, toImportSelection, type ImportSummary, type UpToDate } from '../../features/transfer/review'
import { selectAll, type TreeSelection } from '../../features/transfer/selection'
import { plural } from '../../lib/plural'
import { useStore } from '../../store/useStore'
import { Modal, ModalBody, ModalFooter } from '../Modal'
import { ConflictList } from './ConflictList'
import { DictionaryImportList } from './DictionaryImportList'
import { SelectionTree } from './SelectionTree'
import { primaryButton, secondaryButton } from './styles'

/** The file the user chose, with its content, or the reason it cannot be imported. */
export interface ImportSource {
  /** Tells files apart, so that choosing another file starts the dialog over. */
  id: number
  name: string
  file?: ExportFile
  /** What differs between the file and the current format. Only given together with `file`. */
  issues?: ImportIssues
  error?: string
}

interface Props {
  open: boolean
  source: ImportSource
  onClose: () => void
  /** Called when the user chooses another file inside the dialog. */
  onChooseAnother: (file: File) => void
}

/** Imports the content of an export file: choose what to take from it, decide where it differs from what the app has, and add it. */
export function ImportDialog({ open, source, onClose, onChooseAnother }: Props) {
  return (
    <Modal open={open} title="Import" onClose={onClose} wide>
      {source.file ? (
        <ImportFlow key={source.id} name={source.name} file={source.file} issues={source.issues} onClose={onClose} onChooseAnother={onChooseAnother} />
      ) : (
        <>
          <ModalBody>
            <p role="alert" className="text-sm leading-relaxed text-(--tone-red)">
              The file “{source.name}” cannot be imported. {source.error}
            </p>
          </ModalBody>
          <ModalFooter>
            <ChooseFile label="Choose another file…" onFile={onChooseAnother} />
            <button type="button" onClick={onClose} className={secondaryButton}>
              Close
            </button>
          </ModalFooter>
        </>
      )}
    </Modal>
  )
}

function ChooseFile({ label, onFile }: { label: string; onFile: (file: File) => void }) {
  return (
    <label className={`${secondaryButton} cursor-pointer focus-within:outline-2 focus-within:outline-(--accent)`}>
      {label}
      <input
        type="file"
        accept=".json,application/json"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0]
          // Clearing the input makes it possible to choose the same file again, for example after it was changed.
          e.target.value = ''
          if (file) onFile(file)
        }}
      />
    </label>
  )
}

type Stage = 'issues' | 'choose' | 'resolve' | 'done'

function summaryLines(summary: ImportSummary): string[] {
  return [
    summary.addedTranslations > 0 && `${plural(summary.addedTranslations, 'translation', 'translations')} added`,
    summary.changedTranslations > 0 && `${plural(summary.changedTranslations, 'existing translation', 'existing translations')} changed`,
    summary.replacedSentences > 0 && `${plural(summary.replacedSentences, 'sentence', 'sentences')} replaced with the imported version`,
    summary.addedSentences > 0 && `${plural(summary.addedSentences, 'sentence', 'sentences')} added to existing translations`,
    summary.newFolders > 0 && `${plural(summary.newFolders, 'folder', 'folders')} created`,
    summary.newDictionaries > 0 && `${plural(summary.newDictionaries, 'dictionary', 'dictionaries')} added`,
    summary.newWords > 0 && `${plural(summary.newWords, 'word', 'words')} added to dictionaries`,
    summary.newRows > 0 && `${plural(summary.newRows, 'translation row', 'translation rows')} added to words in dictionaries`,
    summary.newLinks > 0 && `${plural(summary.newLinks, 'link between words', 'links between words')} added`,
  ].filter((line): line is string => Boolean(line))
}

/** What the app has already, which is left out of the list. */
function UpToDateNote({ upToDate }: { upToDate: UpToDate }) {
  const names = [...upToDate.folders.map((name) => `Folder ${name}`), ...upToDate.translations, ...upToDate.dictionaries.map((language) => `Dictionary ${language}`)]
  if (names.length === 0) return null
  const counts = [
    upToDate.translations.length > 0 && plural(upToDate.translations.length, 'translation', 'translations'),
    upToDate.folders.length > 0 && plural(upToDate.folders.length, 'folder', 'folders'),
    upToDate.dictionaries.length > 0 && plural(upToDate.dictionaries.length, 'dictionary', 'dictionaries'),
  ]
    .filter(Boolean)
    .join(', ')
  return (
    <details className="rounded-md border border-(--line) px-3 py-2 text-sm">
      <summary className="cursor-pointer text-(--muted)">Already up to date, so left out: {counts}</summary>
      <ul className="mt-2 list-disc space-y-0.5 pl-5 text-(--muted)">
        {names.map((name, i) => (
          <li key={i} className="break-words">
            {name}
          </li>
        ))}
      </ul>
    </details>
  )
}

/** A scrollable list of what differs in the file, with a heading that says how many there are. */
export function IssueList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null
  return (
    <section>
      <h3 className="text-sm font-medium">
        {title} ({items.length})
      </h3>
      <ul className="mt-1 max-h-56 list-disc space-y-0.5 overflow-y-auto pl-5 text-sm text-(--muted)">
        {items.map((item, i) => (
          <li key={i} className="break-words">
            {item}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** A question with answers of which one is chosen. */
function OrderChoice<T extends string | boolean>({ legend, value, options, onChange }: { legend: string; value: T; options: [T, string][]; onChange: (value: T) => void }) {
  return (
    <fieldset className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      <legend className="mb-1 font-medium">{legend}</legend>
      {options.map(([option, label]) => (
        <label key={label} className="flex cursor-pointer items-center gap-2">
          <input type="radio" name={legend} checked={value === option} onChange={() => onChange(option)} className="accent-(--accent)" />
          {label}
        </label>
      ))}
    </fieldset>
  )
}

interface FlowProps {
  name: string
  file: ExportFile
  issues?: ImportIssues
  onClose: () => void
  onChooseAnother: (file: File) => void
}

function ImportFlow({ name, file, issues, onClose, onChooseAnother }: FlowProps) {
  const [initial] = useState(() => {
    const full = planImport(useStore.getState(), file, selectAllInFile(file))
    return { plan: full, view: importView(file, full) }
  })
  const { view } = initial
  // The plan of everything in the file. It keeps the choices that were made, also when the user goes back to change what is ticked.
  const [plan, setPlan] = useState(initial.plan)
  const [selection, setSelection] = useState<TreeSelection>(() => selectAll(view.tree))
  // A file that differs from the current format first shows how, so the user can cancel before anything is imported.
  const [stage, setStage] = useState<Stage>(issues && hasIssues(issues) ? 'issues' : 'choose')
  const [summary, setSummary] = useState<ImportSummary | null>(null)
  const [order, setOrder] = useState<ImportOrder>({ position: 'above', moveExisting: true })
  const [reordered, setReordered] = useState(false)

  const restricted = useMemo(() => restrictPlan(plan, toImportSelection(view.tree, selection)), [plan, view, selection])
  const effects = useMemo(() => orderEffects(useStore.getState(), restricted, plan, order), [restricted, plan, order])
  const listedDictionaries = plan.dictionaries.filter((dictionary) => view.dictionaries.includes(dictionary.fileLanguage))
  const hasTranslations = view.tree.folders.length + view.tree.loose.length > 0
  const nothingToImport = !hasTranslations && listedDictionaries.length === 0
  const nothingSelected = restricted.translations.length === 0 && restricted.folders.length === 0 && restricted.dictionaries.length === 0
  const review = needsReview(restricted)
  const unresolved = unresolvedCount(restricted)
  const totals = dictionaryTotals(restricted)

  const importNow = () => {
    useStore.setState(applyImport(useStore.getState(), restricted, plan, order))
    setSummary(summarize(restricted))
    setReordered(effects.reorders)
    setStage('done')
  }

  if (stage === 'issues' && issues) {
    return (
      <>
        <ModalBody>
          <p className="text-sm leading-relaxed">
            {issues.newer
              ? 'This file was made by a newer version of the app, so parts of it may not be understood.'
              : 'This file does not match the current format, probably because it was made by an older version of the app.'}{' '}
            What is missing is replaced as the list says, and what cannot be imported is left out.
          </p>
          <IssueList title="Missing from the file" items={issues.missing} />
          <IssueList title="In the file but not imported" items={issues.ignored} />
        </ModalBody>
        <ModalFooter>
          <button type="button" onClick={onClose} className={secondaryButton}>
            Cancel
          </button>
          <button type="button" onClick={() => setStage('choose')} className={primaryButton}>
            Import anyway
          </button>
        </ModalFooter>
      </>
    )
  }

  if (stage === 'done') {
    const lines = summary ? summaryLines(summary) : []
    if (reordered) lines.push('The order of what you already had was changed')
    return (
      <>
        <ModalBody>
          {lines.length > 0 ? (
            <>
              <p className="text-sm">The import is finished:</p>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm">Nothing was changed.</p>
          )}
        </ModalBody>
        <ModalFooter>
          <button type="button" onClick={onClose} className={secondaryButton}>
            Close
          </button>
        </ModalFooter>
      </>
    )
  }

  if (stage === 'resolve') {
    return (
      <>
        <ModalBody>
          <ConflictList plan={restricted} onChange={(change) => setPlan(change)} />
        </ModalBody>
        <ModalFooter>
          {unresolved > 0 && (
            <p role="status" className="mr-auto self-center text-sm text-(--tone-red)">
              {plural(unresolved, 'differing sentence', 'differing sentences')} still without a choice
            </p>
          )}
          <button type="button" onClick={() => setStage('choose')} className={secondaryButton}>
            Back
          </button>
          <button type="button" onClick={importNow} disabled={unresolved > 0} className={primaryButton}>
            Import
          </button>
        </ModalFooter>
      </>
    )
  }

  return (
    <>
      <ModalBody>
        <p className="text-sm leading-relaxed text-(--muted)">
          Importing adds to what you already have. Nothing is removed, and nothing that exists is changed unless you choose so.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <span className="min-w-0 break-words text-sm font-medium">{name}</span>
          <ChooseFile label="Choose another file…" onFile={onChooseAnother} />
        </div>
        {hasTranslations && <SelectionTree data={view.tree} selection={selection} onChange={setSelection} allLabel="All translations" />}
        {listedDictionaries.length > 0 && <DictionaryImportList dictionaries={listedDictionaries} onChange={(change) => setPlan(change)} />}
        {nothingToImport && !effects.reorders && <p className="text-sm">Everything in this file is already in the app, so there is nothing to import.</p>}
        <UpToDateNote upToDate={view.upToDate} />
        {effects.positionMatters && (
          <OrderChoice
            legend="Where the imported items go"
            value={order.position}
            options={[
              ['above', 'Above the others'],
              ['below', 'Below the others'],
            ]}
            onChange={(position) => setOrder({ ...order, position })}
          />
        )}
        {effects.moveExistingMatters && (
          <OrderChoice
            legend="Order of what you already have"
            value={order.moveExisting}
            options={[
              [true, 'Follow the file'],
              [false, 'Keep as it is'],
            ]}
            onChange={(moveExisting) => setOrder({ ...order, moveExisting })}
          />
        )}
      </ModalBody>
      <ModalFooter>
        {!nothingToImport && (
          <p className="mr-auto self-center text-sm text-(--muted)" aria-live="polite">
            {plural(restricted.translations.length, 'translation', 'translations')}
            {listedDictionaries.length > 0 && `, ${plural(totals.newWords, 'new word', 'new words')}, ${plural(totals.newRows, 'new row', 'new rows')}`}
          </p>
        )}
        <button type="button" onClick={onClose} className={secondaryButton}>
          Cancel
        </button>
        <button type="button" onClick={review ? () => setStage('resolve') : importNow} disabled={nothingSelected && !effects.reorders} className={primaryButton}>
          {review ? 'Next' : 'Import'}
        </button>
      </ModalFooter>
    </>
  )
}
