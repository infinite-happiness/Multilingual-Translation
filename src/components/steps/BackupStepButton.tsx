import { useStore } from '../../store/useStore'
import { focusOpenStep } from '../../lib/scroll'

/** Goes to the Backup step, leaving the current step as it is. */
export function BackupStepButton() {
  const openStep = useStore((s) => s.openStep)

  const goToBackup = () => {
    openStep('backup')
    focusOpenStep()
  }

  return (
    <button type="button" onClick={goToBackup} className="rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted)">
      Backup
    </button>
  )
}
