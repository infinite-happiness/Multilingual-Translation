import { useEffect, useRef } from 'react'
import { plural } from '../../lib/plural'
import {
  allState,
  folderState,
  toggleAll,
  toggleDictionary,
  toggleFolder,
  toggleItem,
  type CheckState,
  type TreeData,
  type TreeItem,
  type TreeSelection,
} from '../../features/transfer/selection'

interface CheckboxProps {
  state: CheckState
  label: string
  detail?: string
  strong?: boolean
  onChange: () => void
}

function Checkbox({ state, label, detail, strong, onChange }: CheckboxProps) {
  const input = useRef<HTMLInputElement>(null)

  // The mixed state of a checkbox can only be set from script.
  useEffect(() => {
    if (input.current) input.current.indeterminate = state === 'some'
  }, [state])

  return (
    <label className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1 hover:bg-(--raised)">
      <input ref={input} type="checkbox" checked={state === 'all'} onChange={onChange} className="mt-0.5 size-4 shrink-0 accent-(--accent)" />
      <span className="min-w-0 flex-1">
        <span className={`block break-words text-sm ${strong ? 'font-medium' : ''}`}>{label}</span>
        {detail && <span className="block break-words text-xs text-(--muted)">{detail}</span>}
      </span>
    </label>
  )
}

const heading = 'mb-1 text-sm font-medium text-(--muted)'

interface Props {
  data: TreeData
  selection: TreeSelection
  onChange: (selection: TreeSelection) => void
}

/** Checkboxes for folders (each with its translations), translations that are not in a folder, and dictionaries. */
export function SelectionTree({ data, selection, onChange }: Props) {
  const item = (entry: TreeItem) => (
    <li key={entry.id}>
      <Checkbox state={selection.items.has(entry.id) ? 'all' : 'none'} label={entry.label} detail={entry.detail} onChange={() => onChange(toggleItem(selection, entry.id))} />
    </li>
  )

  return (
    <div className="space-y-4">
      <Checkbox state={allState(data, selection)} label="Everything" strong onChange={() => onChange(toggleAll(data, selection))} />

      {data.folders.length > 0 && (
        <section aria-label="Folders">
          <h3 className={heading}>Folders</h3>
          <ul className="space-y-1">
            {data.folders.map((folder) => (
              <li key={folder.name}>
                <Checkbox
                  state={folderState(folder, selection)}
                  label={folder.name}
                  detail={folder.detail ?? (folder.items.length === 0 ? 'No translations' : plural(folder.items.length, 'translation', 'translations'))}
                  strong
                  onChange={() => onChange(toggleFolder(folder, selection))}
                />
                {folder.items.length > 0 && <ul className="ml-4 border-l border-(--line) pl-2">{folder.items.map(item)}</ul>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.loose.length > 0 && (
        <section aria-label="Translations that are not in a folder">
          <h3 className={heading}>{data.folders.length > 0 ? 'Not in a folder' : 'Translations'}</h3>
          <ul>{data.loose.map(item)}</ul>
        </section>
      )}

      {data.dictionaries.length > 0 && (
        <section aria-label="Dictionaries">
          <h3 className={heading}>Dictionaries</h3>
          <ul>
            {data.dictionaries.map((dictionary) => (
              <li key={dictionary.id}>
                <Checkbox
                  state={selection.dictionaries.has(dictionary.id) ? 'all' : 'none'}
                  label={dictionary.label}
                  detail={dictionary.detail}
                  onChange={() => onChange(toggleDictionary(selection, dictionary.id))}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
