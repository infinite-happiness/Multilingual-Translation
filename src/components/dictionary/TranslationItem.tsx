import type { DictTranslation } from '../../features/dictionary/types'
import { compactButton, compactFieldClass, translationColumns } from './styles'

interface Props {
  index: number
  count: number
  translation: DictTranslation
  onChange: (patch: Partial<DictTranslation>) => void
  onMove: (direction: -1 | 1) => void
  onRemove: () => void
}

/**
 * One translation of a word as a row of the translations table: its number, the translation, an example and the priority
 * controls. Below the md breakpoint the example moves to a second line under the translation.
 */
export function TranslationItem({ index, count, translation, onChange, onMove, onRemove }: Props) {
  return (
    <li className={`grid items-center gap-x-2 gap-y-1 ${translationColumns}`}>
      <span className="grid size-6 place-items-center rounded-full bg-(--bg) text-xs font-medium tabular-nums text-(--accent)">{index + 1}</span>
      <input
        value={translation.text}
        onChange={(e) => onChange({ text: e.target.value })}
        aria-label={`Translation ${index + 1}`}
        className={compactFieldClass}
      />
      <input
        value={translation.example}
        onChange={(e) => onChange({ example: e.target.value })}
        aria-label={`Example ${index + 1}`}
        className={`${compactFieldClass} col-span-2 col-start-2 md:col-span-1 md:col-start-auto`}
      />
      {/* Placed explicitly so the buttons stay at the end of the first line when the example is on a second one. */}
      <div className="col-start-3 row-start-1 flex justify-end gap-1 md:col-start-4">
        <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Move translation up" className={compactButton}>
          ↑
        </button>
        <button type="button" onClick={() => onMove(1)} disabled={index === count - 1} aria-label="Move translation down" className={compactButton}>
          ↓
        </button>
        <button type="button" onClick={onRemove} aria-label="Remove translation" className={compactButton}>
          ✕
        </button>
      </div>
    </li>
  )
}
