import { useEffect, useState, type ReactNode } from 'react'
import { useStore } from '../store/useStore'
import { STEPS, type StepKey } from '../features/translation/steps'
import { Sidebar } from '../components/sidebar/Sidebar'
import { Footer } from '../components/Footer'
import { SaveStatus } from '../components/SaveStatus'
import { DictionaryView } from '../components/dictionary/DictionaryView'
import { StepCard } from '../components/steps/StepCard'
import { IntroStep } from '../components/steps/IntroStep'
import { TitleStep } from '../components/steps/TitleStep'
import { FolderStep } from '../components/steps/FolderStep'
import { LanguageStep } from '../components/steps/LanguageStep'
import { PasteStep } from '../components/steps/PasteStep'
import { SentencesStep } from '../components/steps/SentencesStep'
import { TranslateStep } from '../components/steps/TranslateStep'
import { ErrorCheckStep } from '../components/steps/ErrorCheckStep'
import { FinalTextStep } from '../components/steps/FinalTextStep'
import { toParagraphs } from '../features/translation/sentences'
import { languagesSummary } from '../features/translation/languages'
import { filledFields } from '../features/translation/publishing'
import { BackupStep } from '../components/steps/BackupStep'
import { AudiobookStep } from '../components/steps/AudiobookStep'
import { scrollToStickyBar } from '../lib/scroll'

// Steps without an entry here are shown as locked until they are built.
const BODIES: Partial<Record<StepKey, ReactNode>> = {
  intro: <IntroStep />,
  title: <TitleStep />,
  folder: <FolderStep />,
  language: <LanguageStep />,
  text: <PasteStep />,
  sentences: <SentencesStep />,
  translate: <TranslateStep />,
  errors: <ErrorCheckStep />,
  final: <FinalTextStep />,
  backup: <BackupStep />,
  audiobook: <AudiobookStep />,
}

export function App() {
  const { theme, draft, history, folders, dictionaries, toggleStep, switchStep, setFocus } = useStore()
  // Language of the dictionary shown instead of the translation steps, if any.
  const [dictionaryLanguage, setDictionaryLanguage] = useState<string | null>(null)
  // Whether the sidebar drawer is open; it only is a drawer on small screens.
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // The theme class lives on <html> so the CSS variables apply to the whole page.
  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light')
  }, [theme])

  // Restores the field that was focused when this translation was last open.
  useEffect(() => {
    if (draft.focus) document.getElementById(draft.focus)?.focus()
  }, [draft.id])

  const paragraphs = toParagraphs(draft.sentences)
  const sentenceCount = draft.sentences.length
  const translatedCount = draft.sentences.filter((sentence) => sentence.translation.trim()).length
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

  const summaries: Partial<Record<StepKey, string | undefined>> = {
    intro: 'AI Optimized Multilingual Translation',
    title: draft.title || undefined,
    folder: draft.folder || (draft.done.includes('folder') ? 'No folder' : undefined),
    language: draft.language ? languagesSummary(draft.language, draft.sourceLanguages) : undefined,
    sentences: draft.done.includes('sentences') ? `${plural(sentenceCount, 'sentence')} in ${plural(paragraphs.length, 'paragraph')}` : undefined,
    translate: translatedCount > 0 ? `${translatedCount} of ${plural(sentenceCount, 'sentence')} translated` : undefined,
    text: draft.text ? draft.text.replace(/\s+/g, ' ') : undefined,
  }

  // Shown after the summary while a step is minimized. The Title step lists its publishing values, without labels and without the source URL.
  const details: Partial<Record<StepKey, string | undefined>> = {
    title: filledFields(draft.publishing).map((field) => field.value).join(' · ') || undefined,
  }

  // The Audiobook and Backup steps have no button that marks them done, so they are done as soon as their tools can be used.
  // For Backup that is any tool except Save: an export, or saving or copying the sentences or the dictionary.
  const readyByContent: Partial<Record<StepKey, boolean>> = {
    audiobook: sentenceCount > 0,
    backup:
      sentenceCount > 0 ||
      history.some((entry) => entry.id === draft.id) ||
      folders.includes(draft.folder) ||
      Object.keys(dictionaries[draft.language]?.words ?? {}).length > 0,
  }

  const statusOf = (i: number): 'done' | 'active' | 'locked' | 'unbuilt' => {
    const step = STEPS[i]
    if (!(step.key in BODIES)) return 'unbuilt'
    if (draft.done.includes(step.key) || readyByContent[step.key]) return 'done'
    // A step that works on the sentences can only be used once the text has been split into sentences.
    return step.needsText && draft.sentences.length === 0 ? 'locked' : 'active'
  }

  // The list of steps in the chooser of every step card.
  const chooserSteps = STEPS.map((s, i) => ({ key: s.key, n: i + 1, title: s.title, status: statusOf(i) }))

  // Minimizes the step `from`, opens the step `to` and, once it has rendered open, scrolls it so that its sticky bar is showing.
  const switchTo = (from: StepKey, to: StepKey) => {
    switchStep(from, to)
    requestAnimationFrame(() => {
      const card = document.querySelector(`[data-step-key="${to}"]`)
      if (card) scrollToStickyBar(card)
    })
  }

  return (
    <div className="relative flex h-full flex-col md:flex-row">
      {/* On small screens the top bar lies over the scrolling area, so that the sticky bar of a step can take its place next to the menu button. */}
      <header className="absolute inset-x-0 top-0 z-20 flex h-12 items-center border-b border-(--line) bg-(--surface) px-2 md:hidden">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open the menu"
          aria-expanded={sidebarOpen}
          aria-controls="sidebar"
          className="grid size-9 place-items-center rounded-md text-(--muted) hover:text-(--text)"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </header>
      {sidebarOpen && <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-30 bg-black/50 md:hidden" aria-hidden />}
      <Sidebar
        open={sidebarOpen}
        dictionary={dictionaryLanguage}
        onOpenDictionary={(language) => {
          setDictionaryLanguage(language)
          setSidebarOpen(false)
        }}
        onLeaveDictionary={() => {
          setDictionaryLanguage(null)
          setSidebarOpen(false)
        }}
      />
      <main className="min-w-0 flex-1 overflow-y-auto max-md:scroll-pt-12">
        {/* The footer sits below the content, and at the bottom of the screen when the content is shorter than the screen. */}
        <div className="flex min-h-full flex-col p-4 pt-16 md:p-8">
          <SaveStatus />
          <div className="flex-1">
            {/* A dictionary replaces the steps; the steps are keyed on the draft id so inputs reset when switching translations. */}
            {dictionaryLanguage ? (
              <DictionaryView key={dictionaryLanguage} language={dictionaryLanguage} onBack={() => setDictionaryLanguage(null)} />
            ) : (
              <div key={draft.id} onFocus={(e) => e.target.id && e.target.id !== draft.focus && setFocus(e.target.id)} className="mx-auto max-w-3xl space-y-3">
                {STEPS.map((s, i) => (
                  <StepCard
                    key={s.key}
                    stepKey={s.key}
                    n={i + 1}
                    title={s.title}
                    status={statusOf(i)}
                    open={draft.open.includes(s.key)}
                    summary={summaries[s.key]}
                    detail={details[s.key]}
                    onToggle={() => toggleStep(s.key)}
                    steps={chooserSteps}
                    onSwitch={(to) => switchTo(s.key, to)}
                  >
                    {BODIES[s.key]}
                  </StepCard>
                ))}
              </div>
            )}
          </div>
          <Footer />
        </div>
      </main>
    </div>
  )
}
