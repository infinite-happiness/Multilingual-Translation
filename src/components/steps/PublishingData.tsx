import { useStore } from '../../store/useStore'
import { filledFields, publishingSheet, publishingText } from '../../features/translation/publishing'
import { useCopy } from '../../lib/useCopy'
import { SourceUrlButtons } from './SourceUrlButtons'
import { StepLink } from './StepLink'
import { SheetCopyButton } from '../sheets/SheetCopyButton'
import { sheetButton } from '../sheets/styles'

/** The publishing data of the translation, with buttons for copying it as free text or to a spreadsheet. */
export function PublishingData() {
  const publishing = useStore((s) => s.draft.publishing)
  const { copy, label } = useCopy<'text'>()
  const fields = filledFields(publishing)
  const sourceUrl = publishing.sourceUrl.trim()

  return (
    <section className="space-y-3 border-t border-(--line) pt-6">
      <h3 className="text-lg font-medium">Publishing data</h3>
      {fields.length === 0 && !sourceUrl ? (
        <p className="text-sm text-(--muted)">
          No publishing data was entered. It can be added in the <StepLink step="title">Title step</StepLink>.
        </p>
      ) : (
        <dl className="grid max-w-prose gap-x-4 gap-y-1 sm:grid-cols-[max-content_1fr]">
          {fields.map((f) => (
            <div key={f.label} className="contents">
              <dt className="text-(--muted)">{f.label}</dt>
              <dd className="break-words whitespace-pre-wrap">{f.value}</dd>
            </div>
          ))}
          {sourceUrl && (
            <div className="contents">
              <dt className="text-(--muted)">Source text URL</dt>
              <dd className="flex items-center gap-2">
                <span className="min-w-0 break-all">{sourceUrl}</span>
                <SourceUrlButtons value={sourceUrl} />
              </dd>
            </div>
          )}
        </dl>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={fields.length === 0} onClick={() => copy('text', publishingText(publishing))} className={sheetButton}>
          {label('text', 'Copy text')}
        </button>
        <SheetCopyButton text={() => publishingSheet(publishing)} disabled={fields.length === 0} />
      </div>
    </section>
  )
}
