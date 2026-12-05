import { useSaveStatus, type SaveProblem } from '../storage/status'

const MESSAGES: Record<SaveProblem, string> = {
  unavailable: 'This browser does not let this page save anything, so your work only lasts while this page stays open.',
  unreadable: 'The saved data could not be read, so nothing is saved, to avoid writing over it.',
  failed: 'Saving failed, for example because the storage is full, so your latest changes are not saved yet. It will try again.',
  file: 'The project could not be written to its file. Try Save project as, or Export.',
}

/** A warning at the top of the page while the work is not being saved. */
export function SaveStatus() {
  const problem = useSaveStatus((s) => s.problem)
  if (!problem) return null
  return (
    <div role="alert" className="mb-4 rounded-md border border-(--tone-red) px-4 py-2 text-sm text-(--tone-red)">
      {MESSAGES[problem]}
      {problem !== 'file' && ' Make a backup in the Backup step to keep your work.'}
    </div>
  )
}
