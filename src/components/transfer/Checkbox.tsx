import { useEffect, useRef } from 'react'
import type { CheckState } from '../../features/transfer/selection'

interface Props {
  state: CheckState
  label: string
  detail?: string
  strong?: boolean
  disabled?: boolean
  onChange: () => void
}

/** A checkbox with a label and an optional line under it. It can show a mixed state, for something that stands for several things. */
export function Checkbox({ state, label, detail, strong, disabled, onChange }: Props) {
  const input = useRef<HTMLInputElement>(null)

  // The mixed state of a checkbox can only be set from script.
  useEffect(() => {
    if (input.current) input.current.indeterminate = state === 'some'
  }, [state])

  return (
    <label className={`flex items-start gap-2 rounded-md px-2 py-1 ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-(--raised)'}`}>
      <input
        ref={input}
        type="checkbox"
        checked={state === 'all'}
        disabled={disabled}
        onChange={onChange}
        className="mt-0.5 size-4 shrink-0 accent-(--accent)"
      />
      <span className="min-w-0 flex-1">
        <span className={`block break-words text-sm ${strong ? 'font-medium' : ''}`}>{label}</span>
        {detail && <span className="block break-words text-xs text-(--muted)">{detail}</span>}
      </span>
    </label>
  )
}
