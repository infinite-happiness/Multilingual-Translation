import type { ReactNode } from 'react'
import { useStepState } from '../../lib/viewState'

interface Props {
  title: string
  children: ReactNode
}

/** A block of text that is folded away until the user opens it, for instructions that are only needed once. */
export function Collapsible({ title, children }: Props) {
  const [open, setOpen] = useStepState(`open:${title}`, false)

  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="max-w-3xl rounded-lg border border-(--line) px-4 py-2">
      <summary className="cursor-pointer text-sm font-medium">{title}</summary>
      <div className="space-y-3 pt-3 pb-2">{children}</div>
    </details>
  )
}
