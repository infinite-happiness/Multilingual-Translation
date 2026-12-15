import { useStore } from '../../store/useStore'
import { PUBLISHING_VALUE_FIELDS, type Publishing } from '../../features/translation/publishing'
import { chip, field } from './fieldStyles'

interface Props {
  publishing: Publishing
  onChange: (publishing: Publishing) => void
  /** Called when Enter is pressed in a field that is typed on one line. */
  onEnter: () => void
  /** The start of the element ids, so that two copies on the screen do not share ids. */
  idPrefix?: string
}

/** The text fields of the publishing data, without the source text URL. The one-line fields offer the values that already exist as buttons. */
export function PublishingFields({ publishing, onChange, onEnter, idPrefix = 'publishing' }: Props) {
  const publishingValues = useStore((s) => s.publishingValues)

  return (
    <>
      {PUBLISHING_VALUE_FIELDS.map(({ key, label }) => (
        <div key={key}>
          <label htmlFor={`${idPrefix}-${key}`} className="block text-sm text-(--muted)">
            {label}
          </label>
          <input
            id={`${idPrefix}-${key}`}
            value={publishing[key]}
            onChange={(e) => onChange({ ...publishing, [key]: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && onEnter()}
            className={`${field} mt-1 block text-(--text)`}
          />
          {/* The values that other translations and folders already have, so they can be filled in with a click. */}
          {publishingValues[key].length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {publishingValues[key].map((option) => (
                <button key={option} type="button" onClick={() => onChange({ ...publishing, [key]: option })} className={chip(publishing[key] === option)}>
                  {option}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
      <div>
        <label htmlFor={`${idPrefix}-notes`} className="block text-sm text-(--muted)">
          Notes
        </label>
        <textarea
          id={`${idPrefix}-notes`}
          rows={1}
          value={publishing.notes}
          onChange={(e) => onChange({ ...publishing, notes: e.target.value })}
          className={`${field} mt-1 block field-sizing-content resize-none text-(--text)`}
        />
      </div>
    </>
  )
}
