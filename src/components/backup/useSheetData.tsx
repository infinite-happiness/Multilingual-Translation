import { useMemo, type ReactNode } from 'react'
import { dictionaryFileName, dictionarySheetText } from '../../features/dictionary/sheet'
import { tsvFileName } from '../../features/transfer/fileName'
import { glossaryFor, glossarySheet } from '../../features/translation/glossary'
import { originalName, translationName } from '../../features/translation/languages'
import { originalParagraphs } from '../../features/translation/sentences'
import { sheetText, type SheetColumns } from '../../features/translation/sheet'
import { plural } from '../../lib/plural'
import { useStore } from '../../store/useStore'
import { StepLink } from '../steps/StepLink'

/** One block of data that can be saved as a TSV file or copied to a spreadsheet. */
export interface SheetData {
  id: string
  /** What the data is called in button texts, such as "translation" or "Swedish glossary". */
  name: string
  /** What the data holds, for the explanation next to its buttons. */
  description: ReactNode
  /** The name suggested when the data is saved as a TSV file. */
  fileName: string
  /** The rows in the format of a TSV file, which is also what a spreadsheet accepts when pasted. */
  text: () => string
  disabled: boolean
}

const SENTENCE_DESCRIPTIONS: Record<SheetColumns, string> = {
  translation: 'The translations in one column, row for row with the original.',
  original: 'The original sentences in one column.',
  all: 'The original, the translation, your comment, and the word “completed” for finished sentences, in four columns. Use this one for a full backup.',
}

/**
 * Everything of the open translation that can be saved as TSV or copied to a spreadsheet: its sentences in three layouts,
 * the glossary of each original language and the dictionary of the target language. Both the TSV and the spreadsheet
 * buttons are made from this list, so they always offer the same data.
 */
export function useSheetData(): SheetData[] {
  const draft = useStore((s) => s.draft)
  const dictionary = useStore((s) => s.dictionaries[s.draft.language])
  const language = draft.language

  return useMemo(() => {
    const noSentences = draft.sentences.length === 0
    const noTranslation = !draft.sentences.some((sentence) => sentence.translation.trim())
    const prefix = [draft.folder, draft.title]

    const columnNames: Record<SheetColumns, string> = {
      translation: translationName(language),
      original: originalName(draft.sourceLanguages),
      all: 'all',
    }

    const sentenceData = (columns: SheetColumns): SheetData => ({
      id: columns,
      name: columnNames[columns],
      description: columns === 'translation' && noTranslation ? 'Available once at least one sentence is translated.' : SENTENCE_DESCRIPTIONS[columns],
      fileName: tsvFileName([...prefix, columns]),
      text: () => sheetText(draft.sentences, columns),
      disabled: columns === 'translation' ? noTranslation : noSentences,
    })

    // The glossary only holds the words of the original text that the dictionary has, so it is made for each original language.
    const paragraphs = originalParagraphs(draft.sentences)
    const glossaries: SheetData[] =
      draft.sourceLanguages.length === 0
        ? [
            {
              id: 'glossary',
              name: 'glossary',
              description: (
                <>
                  Choose the <StepLink step="language">original language</StepLink> first, then its glossary can be used here.
                </>
              ),
              fileName: '',
              text: () => '',
              disabled: true,
            },
          ]
        : draft.sourceLanguages.map((source) => {
            const entries = glossaryFor(source.name, paragraphs, dictionary)
            return {
              id: `glossary:${source.name}`,
              name: `${source.name} glossary`,
              description:
                entries.length === 0
                  ? `None of the ${source.name} words of this text are in the dictionary yet.`
                  : `${plural(entries.length, 'word', 'words')} of the ${source.name} text that are in the dictionary, one per row, each with its translations.`,
              fileName: tsvFileName([...prefix, `${source.name} glossary`]),
              text: () => glossarySheet(entries),
              disabled: entries.length === 0,
            }
          })

    const words = dictionary ? Object.keys(dictionary.words).length : 0
    const dictionaryData: SheetData = {
      id: 'dictionary',
      name: language ? `${language} dictionary` : 'dictionary',
      description: !language ? (
        <>
          Choose a <StepLink step="language">target language</StepLink> first, then its dictionary can be used here.
        </>
      ) : words === 0 ? (
        `The ${language} dictionary has no words yet.`
      ) : (
        `The whole ${language} dictionary, ${plural(words, 'word', 'words')}: a header row, then one row per word with its translations, their examples and its custom fields.`
      ),
      fileName: dictionaryFileName(language),
      text: () => (dictionary ? dictionarySheetText(dictionary) : ''),
      disabled: words === 0,
    }

    return [sentenceData('original'), sentenceData('translation'), sentenceData('all'), ...glossaries, dictionaryData]
  }, [draft, dictionary, language])
}
