import { useState } from 'react'
import { field } from './fieldStyles'

/** A field for a length in millimetres, which is saved as soon as it holds a valid number. */
export function MillimetreField({ label, value, min, onChange }: { label: string; value: number; min: number; onChange: (value: number) => void }) {
  // What is being typed, which may be empty or unfinished; null shows the saved value.
  const [typed, setTyped] = useState<string | null>(null)

  return (
    <label className="block text-sm">
      {label} (mm)
      <input
        type="number"
        min={min}
        value={typed ?? value}
        onChange={(event) => {
          setTyped(event.target.value)
          const length = event.target.valueAsNumber
          if (length >= min) onChange(length)
        }}
        onBlur={() => setTyped(null)}
        className={`${field} mt-1`}
      />
    </label>
  )
}
