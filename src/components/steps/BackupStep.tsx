import { JsonSection } from '../backup/JsonSection'
import { SpreadsheetSection } from '../backup/SpreadsheetSection'
import { TsvSection } from '../backup/TsvSection'

export function BackupStep() {
  return (
    <div className="space-y-8">
      <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
        Everything you create here is stored only in this browser. Always backup your translation in other places!
      </p>
      <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
        Below you can find some helpful backup tools.
      </p>

      <JsonSection />
      <TsvSection />
      <SpreadsheetSection />
    </div>
  )
}
