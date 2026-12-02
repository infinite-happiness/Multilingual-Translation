import { useStore } from '../../store/useStore'
import { originalParagraphs } from '../../features/translation/sentences'
import { finalParagraphs } from '../../features/translation/finalText'
import { glossaryFor } from '../../features/translation/glossary'
import { GlossarySet } from './Glossary'
import { PublishingData } from './PublishingData'
import { StepActions } from './StepBar'
import { sameLanguage } from '../../features/translation/languages'
import { useCopy } from '../../lib/useCopy'

export function FinalTextStep() {
  const draft = useStore((s) => s.draft)
  const dictionary = useStore((s) => s.dictionaries[draft.language])
  const history = useStore((s) => s.history)
  const { copy, label } = useCopy<'text' | 'original'>()

  const sentences = originalParagraphs(draft.sentences)

  // The folder glossary covers the translations in the same folder with the same target language (this one included).
  const folderEntries = draft.folder ? history.filter((h) => h.folder === draft.folder && sameLanguage(h.language, draft.language)) : []
  const folderParagraphs = folderEntries.flatMap((h) => originalParagraphs(h.sentences))
  const folderSources = [...draft.sourceLanguages]
  for (const source of folderEntries.flatMap((h) => h.sourceLanguages)) {
    if (!folderSources.some((s) => sameLanguage(s.name, source.name))) folderSources.push(source)
  }
  const paragraphs = finalParagraphs(draft.sentences)
  // The original text of every sentence, in the same paragraph format as the translation.
  const originalText = sentences.map((paragraph) => paragraph.join(' ')).join('\n\n')
  const total = sentences.reduce((sum, paragraph) => sum + paragraph.length, 0)
  const translated = draft.sentences.filter((sentence) => sentence.translation.trim()).length
  const missing = Math.max(0, total - translated)

  return (
    <div className="space-y-4">
      {/* Shown in the sticky bar of the step card, next to its navigation buttons. */}
      <StepActions>
        <button
          type="button"
          disabled={paragraphs.length === 0}
          onClick={() => copy('text', paragraphs.join('\n\n'))}
          className="rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink) disabled:opacity-40"
        >
          {label('text', 'Copy translation')}
        </button>

        <button
          type="button"
          disabled={sentences.length === 0}
          onClick={() => copy('original', originalText)}
          className="rounded-md bg-(--accent) px-4 py-2 text-sm font-medium text-(--accent-ink) disabled:opacity-40"
        >
          {label('original', 'Copy original language text')}
        </button>
      </StepActions>
      {missing > 0 && (
        <p className="text-sm text-(--muted)">
          {missing} {missing === 1 ? 'sentence has' : 'sentences have'} no translation yet and {missing === 1 ? 'is' : 'are'} left out.
        </p>
      )}

      {paragraphs.length === 0 ? (
        <p className="text-(--muted)">The translation will appear here as soon as sentences are translated.</p>
      ) : (
        <div className="max-w-prose space-y-4 leading-relaxed">
          {paragraphs.map((paragraph, i) => (
            <p key={i} className="break-words">
              {paragraph}
            </p>
          ))}
        </div>
      )}

      <PublishingData />

      {draft.sourceLanguages.length > 0 && (
        <section className="space-y-8 border-t border-(--line) pt-6">
          <h3 className="text-lg font-medium">Glossary</h3>
          <GlossarySet title="This translation" sources={draft.sourceLanguages} paragraphs={sentences} dictionary={dictionary} />
          {draft.folder && (
            <GlossarySet title={`The whole folder: ${draft.folder}`} sources={folderSources} paragraphs={folderParagraphs} dictionary={dictionary} />
          )}
        </section>
      )}
    </div>
  )
}
