import { useStore } from '../../store/useStore'
import { StepLink } from '../steps/StepLink'
import { Collapsible } from './Collapsible'

/** The instructions for keeping the translation and the dictionary in a Google Sheet, folded away until opened. */
export function GoogleSheetGuides() {
  const language = useStore((s) => s.draft.language)

  return (
    <>
      <Collapsible title="Back up this translation to a Google Sheet">
        <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
          Google Sheets are free spreadsheets saved on your Google/Gmail account.
          It is useful for viewing your translations sentence-by-sentence, and will include comments for the translations, as well as keeping track of which sentences are marked as complete.
        </p>

        <ol className="max-w-prose list-decimal space-y-1 pl-5 text-sm leading-relaxed text-(--muted) marker:text-(--accent)">
          <li>
            Open{' '}
            <a href="https://drive.google.com/" target="_blank" rel="noopener noreferrer" className="underline hover:text-(--accent)">
              Google Drive
            </a>
            .
          </li>

          <li>
            If you don't have a folder, create a new one.
            Click <strong>New</strong> in the top-left corner, then choose{' '}
            <strong>New folder</strong>. Give the folder a name, such as{' '}
            <em>Swedish translations of Shrii Shrii Ánandamúrti's books</em>, and click <strong>Create</strong>.
          </li>

          <li>
            Open the folder, click <strong>New</strong> again, choose{' '}
            <strong>Google Sheets</strong>, and select{' '}
            <strong>Blank spreadsheet</strong>. This creates a new spreadsheet inside
            that folder.
          </li>

          <li>
            Open the new spreadsheet and give it a clear name, for example{' '}
            <em>Elementary Philosophy SWEDISH</em>. You can rename it by clicking the title at
            the top of the page.
          </li>

          <li>
            You can use one tab for each chapter/discourse, and also a tab for the glossary.
            At the bottom of the spreadsheet, click <strong>+</strong> (Add sheet) to
            create a new tab for this translation. Name the tab after chapter/discourse.
          </li>

          <li>
            Press one of the Copy buttons above.
          </li>
        </ol>

        <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
          An empty row marks the end of each paragraph.
        </p>
      </Collapsible>

      <Collapsible title="Back up the dictionary to a Google Sheet">
        <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
          {language
            ? `First create a Google Sheet (see above). Create a tab of for it, for example "${language} dictionary". `
            : (
              <>
                Choose a <StepLink step="language">target language</StepLink> first, then the dictionary of that language can be copied.{' '}
              </>
            )}
          The first row holds the column names, and every following row is one word with its translations, their examples and its custom fields.
        </p>
      </Collapsible>
    </>
  )
}
