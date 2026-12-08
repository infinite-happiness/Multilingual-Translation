/** How far along a step is; it decides how the step's badge and header look. */
export type StepStatus = 'done' | 'active' | 'locked' | 'unbuilt'

interface Props {
  n: number
  status: StepStatus
}

/** The round badge with the step number, or a check mark once the step is done. */
export function StatusBadge({ n, status }: Props) {
  return (
    <span
      className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${
        status === 'done'
          ? 'bg-(--accent) text-(--accent-ink)'
          : status === 'active'
            ? 'border border-(--accent) text-(--accent)'
            : 'border border-(--line) text-(--muted)'
      }`}
    >
      {status === 'done' ? '✓' : n}
    </span>
  )
}
