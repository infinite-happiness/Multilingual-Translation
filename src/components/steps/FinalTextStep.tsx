import { Fragment, useState } from 'react'
import { useStore } from '../../store/useStore'
import { originalParagraphs } from '../../features/translation/sentences'
import { finalParagraphs, finalSentences, originalText } from '../../features/translation/finalText'
import { glossaryFor } from '../../features/translation/glossary'
import { GlossarySet } from './Glossary'
import { PublishingData } from './PublishingData'
import { MissingWordsDialog } from './MissingWordsDialog'
import { secondaryButton } from '../dictionary/styles'
import { BarButton, StepActions } from './StepBar'
import { CheckIcon, DuplicateIcon, FileTextIcon, LinkIcon } from './BarIcons'
import { OpenIcon } from '../OpenIcon'
import { isWebAddress } from '../../features/translation/publishing'
import { originalName, sameLanguage, translationName } from '../../features/translation/languages'
import { useCopy } from '../../lib/useCopy'
import { FinalSentence, commentStyle, notCompletedStyle } from '../sentences/FinalSentence'
import { EditSentenceDialog, type SentenceChanges } from '../sentences/EditSentenceDialog'
import { BackupStepButton } from './BackupStepButton'
import { focusOpenStep } from '../../lib/scroll'

export function FinalTextStep() {
  const draft = useStore((s) => s.draft)
  const dictionary = useStore((s) => s.dictionaries[draft.language])
  const history = useStore((s) => s.history)
  const { copy, label } = useCopy<'text' | 'original' | 'source'>()
  const setTranslation = useStore((s) => s.setTranslation)
  const setCompleted = useStore((s) => s.setCompleted)
  const setComment = useStore((s) => s.setComment)
  const setOriginal = useStore((s) => s.setOriginal)
  const confirmStep = useStore((s) => s.confirmStep)
  // Position of the sentence whose edit dialog is open, starting at 0.
  const [editing, setEditing] = useState<number | null>(null)
  const [findingWords, setFindingWords] = useState(false)

  // Applies what the dialog changed to the sentence it was opened for.
  const saveSentence = (changes: SentenceChanges) => {
    if (editing === null) return
    if (changes.original !== undefined) setOriginal(editing, changes.original)
    if (changes.translation !== undefined) setTranslation(editing, changes.translation)
    if (changes.comment !== undefined) setComment(editing, changes.comment)
    if (changes.completed !== undefined) setCompleted(editing, changes.completed)
    setEditing(null)
  }

  const sentences = originalParagraphs(draft.sentences)

  // The folder glossary covers the translations in the same folder with the same target language (this one included).
  const folderEntries = draft.folder ? history.filter((h) => h.folder === draft.folder && sameLanguage(h.language, draft.language)) : []
  const folderParagraphs = folderEntries.flatMap((h) => originalParagraphs(h.sentences))
  const folderSources = [...draft.sourceLanguages]
  for (const source of folderEntries.flatMap((h) => h.sourceLanguages)) {
    if (!folderSources.some((s) => sameLanguage(s.name, source.name))) folderSources.push(source)
  }
  const paragraphs = finalParagraphs(draft.sentences)
  const finalText = finalSentences(draft.sentences)
  const total = sentences.reduce((sum, paragraph) => sum + paragraph.length, 0)
  const translated = draft.sentences.filter((sentence) => sentence.translation.trim()).length
  const missing = Math.max(0, total - translated)
  const sourceUrl = draft.publishing.sourceUrl.trim()

  const done = () => {
    confirmStep('final')
    focusOpenStep()
  }

  return (
    <div className="space-y-4">
      {/* Shown in the sticky bar of the step card, next to its navigation buttons. */}
      <StepActions main={<BarButton variant="primary" label="Done" icon={<CheckIcon />} onClick={done} />}>
        <BarButton
          variant="step"
          label={label('text', `Copy ${translationName(draft.language)} text`)}
          icon={label('text', '') === 'Copied' ? <CheckIcon /> : <DuplicateIcon />}
          disabled={paragraphs.length === 0}
          onClick={() => copy('text', paragraphs.join('\n\n'))}
        />
        <BarButton
          variant="step"
          label={label('original', `Copy ${originalName(draft.sourceLanguages)} text`)}
          icon={label('original', '') === 'Copied' ? <CheckIcon /> : <FileTextIcon />}
          disabled={sentences.length === 0}
          onClick={() => copy('original', originalText(draft.sentences))}
        />
        {/* A browser does not open local files, so a local path is copied instead. */}
        {sourceUrl &&
          (isWebAddress(sourceUrl) ? (
            <BarButton
              variant="step"
              label="Open source text"
              icon={<OpenIcon className="size-5" />}
              onClick={() => window.open(sourceUrl, '_blank', 'noopener,noreferrer')}
            />
          ) : (
            <BarButton
              variant="step"
              label={label('source', 'Copy source path')}
              icon={label('source', '') === 'Copied' ? <CheckIcon /> : <LinkIcon />}
              onClick={() => copy('source', sourceUrl)}
            />
          ))}
      </StepActions>
      {missing > 0 && (
        <p className="max-w-prose text-sm leading-relaxed text-(--muted)">
          {missing} {missing === 1 ? 'sentence has' : 'sentences have'} no translation yet and {missing === 1 ? 'is' : 'are'} left out.
        </p>
      )}

      {paragraphs.length === 0 ? (
        <p className="max-w-prose text-(--muted)">The translation will appear here as soon as sentences are translated.</p>
      ) : (
        <div className="max-w-prose space-y-4 leading-relaxed">
          <div className="text-sm text-(--muted)">
            Hover over or tap a sentence to see its original.
            <p>
              A <span className={commentStyle}>dotted underline</span> means the sentence has a comment, and <span className={notCompletedStyle}>this color</span> means it is not set as completed yet.
            </p>
          </div>
          {finalText.map((paragraph, i) => (
            <p key={i} className="break-words">
              {paragraph.map((sentence, j) => (
                <Fragment key={sentence.index}>
                  {j > 0 && ' '}
                  <FinalSentence sentence={sentence} onEdit={() => setEditing(sentence.index)} />
                </Fragment>
              ))}
            </p>
          ))}
        </div>
      )}

      <PublishingData />

      <div className="space-y-3 border-t border-(--line) pt-6">
        <h3 className="text-lg font-medium">Automatically find words</h3>
        <button type="button" disabled={!draft.language || sentences.length === 0} onClick={() => setFindingWords(true)} className={secondaryButton}>
          Find words not in dictionary
        </button>
      </div>

      {draft.sourceLanguages.length > 0 && (
        <section className="space-y-3 border-t border-(--line) pt-6">
          <h3 className="text-lg font-medium">Glossary</h3>
          <div className="space-y-8">
            <GlossarySet title="This translation" fileNameParts={[draft.folder, draft.title]} sources={draft.sourceLanguages} paragraphs={sentences} dictionary={dictionary} />
            {draft.folder && (
              <GlossarySet title={`The whole folder: ${draft.folder}`} fileNameParts={[draft.folder]} sources={folderSources} paragraphs={folderParagraphs} dictionary={dictionary} />
            )}
          </div>
        </section>
      )}
      <BackupStepButton />
      <MissingWordsDialog
        open={findingWords}
        onClose={() => setFindingWords(false)}
        language={draft.language}
        translation={{ sentences: sentences.flat(), sources: draft.sourceLanguages.map((s) => s.name) }}
        folder={draft.folder ? { sentences: folderParagraphs.flat(), sources: folderSources.map((s) => s.name) } : undefined}
      />
      <EditSentenceDialog index={editing} sentence={editing !== null ? draft.sentences[editing] : undefined} onSave={saveSentence} onClose={() => setEditing(null)} />
    </div>
  )
}
