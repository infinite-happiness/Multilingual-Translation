import { useRef, useState } from 'react'
import { parseExport } from '../../features/transfer/parse'
import { ImportDialog, type ImportSource } from './ImportDialog'

/**
 * Importing starts with the browser's file dialog, and the dialog of the app only opens once a file is chosen. Call `pick`
 * when the user clicks Import, and put `element` somewhere in the page.
 */
export function useImport() {
  const input = useRef<HTMLInputElement>(null)
  const sequence = useRef(0)
  const [source, setSource] = useState<ImportSource | null>(null)
  const [open, setOpen] = useState(false)

  const load = async (file: File) => {
    sequence.current += 1
    const id = sequence.current
    try {
      const { file: content, issues } = parseExport(await file.text(), file.lastModified)
      setSource({ id, name: file.name, file: content, issues })
    } catch (error) {
      setSource({ id, name: file.name, error: error instanceof Error ? error.message : 'This file could not be read.' })
    }
    setOpen(true)
  }

  const element = (
    <>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0]
          // Clearing the input makes it possible to choose the same file again, for example after it was changed.
          e.target.value = ''
          if (file) void load(file)
        }}
      />
      {source && <ImportDialog open={open} source={source} onClose={() => setOpen(false)} onChooseAnother={(file) => void load(file)} />}
    </>
  )

  return { pick: () => input.current?.click(), element }
}
