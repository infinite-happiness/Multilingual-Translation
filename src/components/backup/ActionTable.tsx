import type { ReactNode } from 'react'

export interface ActionRow {
  /** Identifies the row. */
  id: string
  icon: ReactNode
  /** The text on the button; callers swap it for feedback such as "Copied". */
  label: string
  /** Explains what the button does, shown next to it. */
  description: ReactNode
  onClick: () => void
  disabled?: boolean
}

interface Props {
  rows: ActionRow[]
}

/** A table with a button in the first column and its explanation in the second, so every action is explained where it is pressed. */
export function ActionTable({ rows }: Props) {
  return (
    <table className="w-full max-w-3xl text-left sm:table-fixed">
      <tbody className="divide-y divide-(--line)">
        {rows.map((row) => (
          // On narrow screens the explanation moves under its button, since two columns would leave both too narrow to read.
          <tr key={row.id} className="align-top max-sm:block max-sm:py-2">
            <th scope="row" className="py-2 pr-4 font-normal sm:w-2/5 max-sm:block max-sm:py-0">
              <button
                type="button"
                onClick={row.onClick}
                disabled={row.disabled}
                className="inline-flex w-full items-center gap-2 rounded-md border border-(--line) px-3 py-1.5 text-left text-sm hover:border-(--muted) disabled:cursor-not-allowed disabled:opacity-40"
              >
                {row.icon}
                <span>{row.label}</span>
              </button>
            </th>
            <td className="py-2 text-sm leading-relaxed text-(--muted) max-sm:block max-sm:pt-1 max-sm:pb-0">{row.description}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
