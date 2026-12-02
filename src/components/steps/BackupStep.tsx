import { useStore } from '../../store/useStore'
import { BackupPanel } from '../backup/BackupPanel'
import { SheetCopyButtons } from '../sheets/SheetCopyButtons'
import { DictionaryCopyButton } from '../sheets/DictionaryCopyButton'

export function BackupStep() {
  const language = useStore((s) => s.draft.language)

  return (
    <div className="space-y-8">
      <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
        Everything you create here is stored only in this browser. Always backup your translation in other places!
      </p>
      <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
        Below you can find some helpful backup tools.
      </p>

      <section className="space-y-3">
        <h3 className="font-medium">Spreadsheet or TSV</h3>

        <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
          If you're familiar with spreadsheets or TSV files, use the buttons below.
        </p>

        <ul className="max-w-prose list-disc space-y-1 pl-5 text-sm leading-relaxed text-(--muted) marker:text-(--muted)">
          <li>
            <strong>Copy original:</strong> the sentences in one column.
          </li>
          <li>
            <strong>Copy translation:</strong> the translations in one column, row
            for row with the original.
          </li>
          <li>
            <strong>Copy all:</strong> the original, the translation, your comment,
            and the word “completed” for finished sentences, in four columns. Use
            this one for a full backup.
          </li>
        </ul>

        <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
          An empty row marks the end of each paragraph.
        </p>

        <SheetCopyButtons />
      </section>

      <section className="space-y-3">
        <h3 className="font-medium">Back up this translation to a Google Sheet</h3>
        <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
          Google Sheets are free spreadsheets saved on your Google/Gmail account.
          It is useful for viewing your translations sentence-by-sentence, and will include comments for the translations, as well as keeping track of which sentences are marked as complete.
        </p>

        <ol className="max-w-prose list-decimal space-y-1 pl-5 text-sm leading-relaxed text-(--muted) marker:text-(--accent)">
          <li>
            Open{" "}
            <a
              href="https://drive.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-(--accent)"
            >
              Google Drive
            </a>
            .
          </li>

          <li>
            If you don't have a folder, create a new one.
            Click <strong>New</strong> in the top-left corner, then choose{" "}
            <strong>New folder</strong>. Give the folder a name, such as{" "}
            <em>Swedish translations of Shrii Shrii Ánandamúrti's books</em>, and click <strong>Create</strong>.
          </li>

          <li>
            Open the folder, click <strong>New</strong> again, choose{" "}
            <strong>Google Sheets</strong>, and select{" "}
            <strong>Blank spreadsheet</strong>. This creates a new spreadsheet inside
            that folder.
          </li>

          <li>
            Open the new spreadsheet and give it a clear name, for example{" "}
            <em>Elementary Philosophy SWEDISH</em>. You can rename it by clicking the title at
            the top of the page.
          </li>

          <li>
            You can use one tab for each chapter/discourse, and also a tab for the glossary.
            At the bottom of the spreadsheet, click <strong>+</strong> (Add sheet) to
            create a new tab for this translation. Name the tab after chapter/discourse.
          </li>

          <li>
            Press one of the buttons below.
          </li>
        </ol>

        <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
          An empty row marks the end of each paragraph.
        </p>

        <SheetCopyButtons />
      </section>

      <section className="space-y-3">
        <h3 className="font-medium">Back up the dictionary to a Google Sheet</h3>
        <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
          {language
            ? `Do the same for the ${language} dictionary: create a tab of your own for it, for example "${language} dictionary", press the button, click cell A1 in that tab and paste. `
            : 'Choose a target language first, then the dictionary of that language can be copied. '}
          The first row holds the column names, and every following row is one word with its translations, their examples and its custom fields.
        </p>
        <DictionaryCopyButton language={language} />
      </section>

      <section className="space-y-3">
        <h3 className="font-medium">Back up everything as a file</h3>
        <BackupPanel />
      </section>
    </div>
  )
}
