import { useMemo, useState, type ChangeEvent } from 'react'
import { applyImport } from '../../features/transfer/apply'
import { parseExport } from '../../features/transfer/parse'
import { planImport, selectAllInFile, unresolvedCount, type ImportPlan } from '../../features/transfer/plan'
import { importView, needsReview, restrictPlan, summarize, toImportSelection, type ImportSummary, type ImportView, type UpToDate } from '../../features/transfer/review'
import { allState, selectAll, selectNone, type TreeSelection } from '../../features/transfer/selection'
import { plural } from '../../lib/plural'
import { useStore } from '../../store/useStore'
import { Modal, ModalBody, ModalFooter } from '../Modal'
import { ConflictList } from './ConflictList'
import { SelectionTree } from './SelectionTree'
import { primaryButton, secondaryButton } from './styles'

interface Props {
  open: boolean
  onClose: () => void
}

/** Imports an export file: choose the file and what to take from it, decide where it differs from what the app has, and add it. */
export function ImportDialog({ open, onClose }: Props) {
  return (
    <Modal open={open} title="Import" onClose={onClose} wide>
      <ImportFlow onClose={onClose} />
    </Modal>
  )
}

type Stage = 'choose' | 'resolve' | 'done'

function summaryLines(summary: ImportSummary): string[] {
  return [
    summary.addedTranslations > 0 && `${plural(summary.addedTranslations, 'translation', 'translations')} added`,
    summary.changedTranslations > 0 && `${plural(summary.changedTranslations, 'existing translation', 'existing translations')} changed`,
    summary.replacedSentences > 0 && `${plural(summary.replacedSentences, 'sentence', 'sentences')} replaced with the imported version`,
    summary.addedSentences > 0 && `${plural(summary.addedSentences, 'sentence', 'sentences')} added to existing translations`,
    summary.newFolders > 0 && `${plural(summary.newFolders, 'folder', 'folders')} created`,
    summary.newDictionaries > 0 && `${plural(summary.newDictionaries, 'dictionary', 'dictionaries')} added`,
    summary.newWords > 0 && `${plural(summary.newWords, 'word', 'words')} added to dictionaries`,
    summary.newRows > 0 && `${plural(summary.newRows, 'translation row', 'translation rows')} added to existing words`,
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

function ImportFlow({ onClose }: { onClose: () => void }) {
  const [stage, setStage] = useState<Stage>('choose')
  const [loaded, setLoaded] = useState<{ name: string; view: ImportView } | null>(null)
  // The plan of everything in the file. It keeps the choices that were made, also when the user goes back to change what is ticked.
  const [plan, setPlan] = useState<ImportPlan | null>(null)
  const [selection, setSelection] = useState<TreeSelection>(selectNone)
  const [problem, setProblem] = useState('')
  const [summary, setSummary] = useState<ImportSummary | null>(null)

  const restricted = useMemo(
    () => (plan && loaded ? restrictPlan(plan, toImportSelection(loaded.view.tree, selection)) : null),
    [plan, loaded, selection],
  )
  const tree = loaded?.view.tree
  const hasChoices = tree !== undefined && tree.folders.length + tree.loose.length + tree.dictionaries.length > 0
  const nothingSelected = !tree || allState(tree, selection) === 'none'
  const review = restricted !== null && needsReview(restricted)
  const unresolved = restricted ? unresolvedCount(restricted) : 0

  const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Clearing the input makes it possible to choose the same file again, for example after it was changed.
    event.target.value = ''
    if (!file) return
    setProblem('')
    try {
      const parsed = parseExport(await file.text())
      const fullPlan = planImport(useStore.getState(), parsed, selectAllInFile(parsed))
      const view = importView(parsed, fullPlan)
      setLoaded({ name: file.name, view })
      setPlan(fullPlan)
      setSelection(selectAll(view.tree))
    } catch (error) {
      setLoaded(null)
      setPlan(null)
      setProblem(error instanceof Error ? error.message : 'This file could not be read.')
    }
  }

  const importNow = () => {
    if (!restricted) return
    useStore.setState(applyImport(useStore.getState(), restricted))
    setSummary(summarize(restricted))
    setStage('done')
  }

  if (stage === 'done') {
    const lines = summary ? summaryLines(summary) : []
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

  if (stage === 'resolve' && restricted) {
    return (
      <>
        <ModalBody>
          <ConflictList plan={restricted} onChange={(change) => setPlan((current) => (current ? change(current) : current))} />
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
          <label className={`${secondaryButton} cursor-pointer focus-within:outline-2 focus-within:outline-(--accent)`}>
            Choose a file…
            <input type="file" accept=".json,application/json" onChange={chooseFile} className="sr-only" />
          </label>
          {loaded && <span className="min-w-0 break-words text-sm text-(--muted)">{loaded.name}</span>}
        </div>
        {problem && (
          <p role="alert" className="text-sm text-(--tone-red)">
            {problem}
          </p>
        )}
        {loaded && tree && (
          <>
            {hasChoices ? (
              <SelectionTree data={tree} selection={selection} onChange={setSelection} />
            ) : (
              <p className="text-sm">Everything in this file is already in the app, so there is nothing to import.</p>
            )}
            <UpToDateNote upToDate={loaded.view.upToDate} />
          </>
        )}
      </ModalBody>
      <ModalFooter>
        {loaded && hasChoices && (
          <p className="mr-auto self-center text-sm text-(--muted)" aria-live="polite">
            {plural(selection.items.size, 'translation', 'translations')}, {plural(selection.dictionaries.size, 'dictionary', 'dictionaries')}
          </p>
        )}
        <button type="button" onClick={onClose} className={secondaryButton}>
          Cancel
        </button>
        <button type="button" onClick={review ? () => setStage('resolve') : importNow} disabled={nothingSelected} className={primaryButton}>
          {review ? 'Next' : 'Import'}
        </button>
      </ModalFooter>
    </>
  )
}
