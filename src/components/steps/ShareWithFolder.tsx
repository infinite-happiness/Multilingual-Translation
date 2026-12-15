import { Fragment, useId } from 'react'
import { useStore } from '../../store/useStore'
import type { Conflict } from '../../features/translation/folderSharing'
import type { StepKey } from '../../features/translation/steps'
import { focusOpenStep } from '../../lib/scroll'

interface Props {
  label: string
  /** What is said under the label. */
  hint: string
  checked: boolean
  onChange: (checked: boolean) => void
  /** The fields that stop the box from being ticked, with where their different values are. The box is disabled while there are any. */
  conflicts: Conflict[]
  /** The step that is opened in a translation when its name is clicked, which is where its value can be changed. */
  step: StepKey
}

/** The box for sharing data with all translations of the folder. When it cannot be ticked, the differing values are listed under it. */
export function ShareWithFolder({ label, hint, checked, onChange, conflicts, step }: Props) {
  const { history, openEntry, openStep } = useStore()
  const conflictsId = useId()
  const blocked = conflicts.length > 0

  const open = (id: string) => {
    const entry = history.find((h) => h.id === id)
    if (!entry) return
    openEntry(entry)
    openStep(step)
    focusOpenStep()
  }

  return (
    <div className="max-w-prose space-y-2 text-sm">
      <label className="flex items-start gap-2">
        <input
          type="checkbox"
          checked={checked}
          disabled={blocked}
          aria-describedby={blocked ? conflictsId : undefined}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 size-4 accent-(--accent)"
        />
        <span>
          {label}
          <span className="block text-(--muted)">{hint}</span>
        </span>
      </label>
      {blocked && (
        <div id={conflictsId} className="space-y-2 rounded-md border border-(--line) p-3 text-(--muted)">
          <p>This can't be shared yet, because the translations in this folder have different values. Open them and change or clear the values that differ.</p>
          <ul className="space-y-2">
            {conflicts.map((conflict) => (
              <li key={conflict.label}>
                <span className="font-medium text-(--text)">{conflict.label}</span>
                <ul className="mt-1 space-y-1">
                  {conflict.values.map(({ value, holders }) => (
                    <li key={value} className="break-words">
                      <span className="whitespace-pre-line text-(--text)">“{value}”</span> in{' '}
                      {holders.map((holder, i) => (
                        <Fragment key={holder.id}>
                          {i > 0 && ', '}
                          {holder.own ? (
                            'this translation'
                          ) : (
                            <button type="button" onClick={() => open(holder.id)} className="text-(--accent) underline">
                              {holder.title}
                            </button>
                          )}
                        </Fragment>
                      ))}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
