import type { ReactNode } from 'react'

interface Props {
  title: string
  children: ReactNode
}

/** A block of text that is folded away until the user opens it, for instructions that are only needed once. */
export function Collapsible({ title, children }: Props) {
  return (
    <details className="max-w-3xl rounded-lg border border-(--line) px-4 py-2">
      <summary className="cursor-pointer text-sm font-medium">{title}</summary>
      <div className="space-y-3 pt-3 pb-2">{children}</div>
    </details>
  )
}
