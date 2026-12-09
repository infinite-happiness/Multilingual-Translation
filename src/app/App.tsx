import { useEffect, useRef, useState, type ReactNode } from 'react'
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
import { scrollToStart } from '../lib/scroll'
import { useViewHistory, type View } from '../lib/useViewHistory'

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
  const { theme, draft, history, folders, dictionaries, openStep, openEntry, setFocus } = useStore()
  // Language of the dictionary shown instead of the translation steps, if any.
  const [dictionaryLanguage, setDictionaryLanguage] = useState<string | null>(null)
  // Whether the sidebar drawer is open; it only is a drawer on small screens.
  const [sidebarOpen, setSidebarOpen] = useState(false)
  // Where the current step shows its bar, above the scrolling area.
  const [barHost, setBarHost] = useState<HTMLElement | null>(null)
  // The scrolling area, whose scroll position goes into the browser history.
  const mainRef = useRef<HTMLElement>(null)
  // Where the page was when the dictionary was opened from a step, so that "Back to translation" can return to it.
  const stepPlace = useRef<{ translation: string; scroll: number; focus: typeof draft.focus } | null>(null)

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

  // Shown after the summary in the overview. The Title step lists its publishing values, without labels and without the source URL.
  const details: Partial<Record<StepKey, string | undefined>> = {
    title: filledFields(draft.publishing).map((field) => field.value).join(' · ') || undefined,
  }

  // The Audiobook and Backup steps also count as done as soon as their tools can be used.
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

  // The list of steps in the overview.
  const overviewSteps = STEPS.map((s, i) => ({ key: s.key, n: i + 1, title: s.title, status: statusOf(i), summary: summaries[s.key], detail: details[s.key] }))

  const isAvailable = (key: StepKey) => overviewSteps.some((s) => s.key === key && s.status !== 'locked' && s.status !== 'unbuilt')
  // Only one step is shown: the one opened last. Without a usable one, it is the first step that is still to be done.
  const currentKey = [...draft.open].reverse().find(isAvailable) ?? overviewSteps.find((s) => s.status === 'active')?.key ?? 'intro'
  const current = overviewSteps.find((s) => s.key === currentKey)!

  // Shows a view from the browser history. Returns false when the view is gone, because the translation it belongs to was deleted.
  const showView = (target: View): boolean => {
    if (target.kind === 'dictionary') {
      setDictionaryLanguage(target.language)
      return true
    }
    if (target.translation !== draft.id) {
      const entry = history.find((h) => h.id === target.translation)
      if (!entry) return false
      openEntry(entry)
      openStep(target.step)
    } else if (target.step !== currentKey) {
      openStep(target.step)
    }
    setDictionaryLanguage(null)
    return true
  }

  const view: View = dictionaryLanguage ? { kind: 'dictionary', language: dictionaryLanguage } : { kind: 'step', translation: draft.id, step: currentKey }
  const jump = useViewHistory({ view, scroller: mainRef, show: showView })

  // Opens a dictionary. Moving from one dictionary to another keeps the place of the step that was left first.
  const openDictionary = (language: string) => {
    if (!dictionaryLanguage) stepPlace.current = { translation: draft.id, scroll: mainRef.current?.scrollTop ?? 0, focus: draft.focus }
    setDictionaryLanguage(language)
  }

  // Leaves the dictionary for the step it was opened from, with the scroll position and the focused field it had.
  const backToTranslation = () => {
    const place = stepPlace.current
    stepPlace.current = null
    setDictionaryLanguage(null)
    if (!place) return
    // The step is drawn again from scratch, so its place is restored once it has rendered. The field is focused without scrolling, then the scroll position is set.
    // The translation is read again here, because another one may have been opened in the meantime.
    requestAnimationFrame(() => {
      if (useStore.getState().draft.id !== place.translation) return
      if (place.focus) document.getElementById(place.focus)?.focus({ preventScroll: true })
      if (mainRef.current) mainRef.current.scrollTop = place.scroll
    })
  }

  // Shows the step `to` and, once it has rendered, scrolls to its start.
  const switchTo = (to: StepKey) => {
    openStep(to)
    requestAnimationFrame(() => {
      const card = document.querySelector('[data-step-open]')
      if (card) scrollToStart(card)
    })
  }

  return (
    <div className="relative flex h-full flex-col md:flex-row">
      {/* On small screens the top bar lies over the scrolling area, and the bar of the step is shown in it, next to the menu button. */}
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
          openDictionary(language)
          setSidebarOpen(false)
        }}
        onLeaveDictionary={() => {
          setDictionaryLanguage(null)
          setSidebarOpen(false)
        }}
      />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div ref={setBarHost} className="max-md:absolute max-md:top-0 max-md:right-0 max-md:left-11 max-md:z-[25]" />
      <main ref={mainRef} className="min-h-0 min-w-0 flex-1 overflow-y-auto max-md:scroll-pt-12">
        {/* The footer sits below the content, and at the bottom of the screen when the content is shorter than the screen. */}
        <div className="flex min-h-full flex-col p-4 pt-16 md:p-8">
          <SaveStatus />
          <div className="flex-1">
            {/* A dictionary replaces the steps; the steps are keyed on the draft id so inputs reset when switching translations. */}
            {dictionaryLanguage ? (
              <DictionaryView key={dictionaryLanguage} language={dictionaryLanguage} onBack={backToTranslation} />
            ) : (
              <div key={draft.id} onFocus={(e) => e.target.id && e.target.id !== draft.focus && setFocus(e.target.id)} className="mx-auto max-w-3xl">
                <StepCard
                  key={current.key}
                  stepKey={current.key}
                  n={current.n}
                  title={current.title}
                  status={current.status}
                  steps={overviewSteps}
                  onSwitch={switchTo}
                  onJump={jump}
                  barHost={barHost}
                >
                  {BODIES[current.key]}
                </StepCard>
              </div>
            )}
          </div>
          <Footer />
        </div>
      </main>
      </div>
    </div>
  )
}
