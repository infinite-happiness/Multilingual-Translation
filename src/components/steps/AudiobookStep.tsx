import { useState } from 'react'
import { useStore } from '../../store/useStore'
import { useCopy } from '../../lib/useCopy'
import { useStepState } from '../../lib/viewState'
import { finalParagraphs, originalText } from '../../features/translation/finalText'
import { originalName, translationName } from '../../features/translation/languages'
import { Collapsible } from '../backup/Collapsible'
import { NoLanguageDialog } from '../NoLanguageDialog'

const GEMINI_URL = 'https://aistudio.google.com/u/0/generate-speech?model=gemini-2.5-pro-preview-tts&pli=1'

// Voices from Google's list of Gemini TTS voices, with the gender Google gives them.
const VOICES = [
  { name: 'Leda', gender: 'female' },
  { name: 'Charon', gender: 'male' },
  { name: 'Zephyr', gender: 'female' },
]

/** Prompts that tell Gemini TTS how to read the translation; the text gets " in <language>" for the translation's target language. */
const PROMPTS = [
  {
    id: 'calm',
    title: 'Calm',
    text: (inLanguage: string) =>
      `Read ${inLanguage}, soothing, calming and relaxed.`,
  },
  {
    id: 'meditative',
    title: 'Meditative',
    text: (inLanguage: string) =>
      `Read ${inLanguage}, spiritual, youthful, epic, soothing, calming and harmonic.`,
  },
  {
    id: 'persuasive',
    title: 'Persuasive',
    text: (inLanguage: string) =>
      `Read ${inLanguage}, blockbuster trailer style, emotional, youthful, epic, soothing, calming and relaxed`,
  },
]

/** Asks an AI to look up which text-to-speech voices for a language let phonemes control the pronunciation. */
const voiceSearchPrompt = (language: string, untranslated: string) =>
  `Search for current text-to-speech providers and services that have voices for ${language} with phoneme support. Include Amazon Polly, Microsoft Azure and Google Cloud, but do not limit the search to them. Check the current official documentation.${
    untranslated
      ? `\n\nThe text has ${untranslated} words that are not translated, and I will use phonemes to pronounce them. Prefer voices that can pronounce ${untranslated} well this way.`
      : ''
  }

For each voice, list: provider, voice name, locale, gender, voice type (for example standard or neural), supported phonetic alphabets (such as IPA or X-SAMPA), free tier, and a link to the documentation.
Create a code for each option that I can click, to tell you which voice I selected.

Only include voices where phoneme support is confirmed for that specific voice or voice type.
If one of the three providers named above has none for ${language}, say so. Also include bilingual or multilingual voices that can speak ${language}.

Guide me to choose a voice, and prefer Google TTS and Amazon Polly, since this software helps with that.
Once the voice is chosen, guide me how to set up the credentials, and explain the requirements such as Google account, debit card, etc.
Don't create a long list of steps for what to do, just ask me to first select the voice, and then guide me one step at a time for what to do.
`

export function AudiobookStep() {
  const language = useStore((s) => s.draft.language)
  const sourceLanguages = useStore((s) => s.draft.sourceLanguages)
  const sentences = useStore((s) => s.draft.sentences)
  const { copy, label } = useCopy<string>()
  const inLanguage = language ? ` in ${language}` : ''
  const translation = finalParagraphs(sentences).join('\n\n')
  // The audiobook is read in one language; phonemes are for the words of the languages that are not translated.
  const [audiobookSource, setAudiobookSource] = useStepState<'original' | 'translation' | null>('audiobookSource', null)
  const spokenLanguages = sourceLanguages.filter((s) => s.translate)
  const untranslated = sourceLanguages.filter((s) => !s.translate).map((s) => s.name).join(' and ')
  const audiobookLanguage =
    audiobookSource === 'original' ? spokenLanguages.map((s) => s.name).join(' and ') : audiobookSource === 'translation' ? language : ''
  const voiceSearch = voiceSearchPrompt(audiobookLanguage || '[language]', untranslated)
  const audiobookSources = [
    { id: 'original' as const, name: originalName(spokenLanguages), disabled: spokenLanguages.length === 0 },
    { id: 'translation' as const, name: translationName(language), disabled: false },
  ]
    const [noLanguage, setNoLanguage] = useState(false)

  // The steps of the phoneme flow, numbered by their order in this list.
  const phonemeSteps = [
    {
      title: 'Choose audiobook language',
      content: (
        <>
          <p className="max-w-prose">
            Choose whether the audiobook is read in the original or in the translation.
            {untranslated && ` Phonemes will be used for the ${untranslated} words, which are not translated.`}
          </p>
          <div className="flex flex-wrap gap-2">
            {audiobookSources.map((source) => (
              <button
                key={source.id}
                type="button"
                disabled={source.disabled}
                aria-pressed={audiobookSource === source.id}
                onClick={() => (source.id === 'translation' && !language ? setNoLanguage(true) : setAudiobookSource(source.id))}
                className={`rounded-md border px-4 py-2 text-sm disabled:pointer-events-none disabled:opacity-50 ${
                  audiobookSource === source.id ? 'border-(--accent) text-(--accent)' : 'border-(--line) hover:border-(--muted)'
                }`}
              >
                {source.name}
              </button>
            ))}
          </div>
        </>
      ),
    },
    {
      title: `Find voices in ${audiobookLanguage || 'your language'} with phoneme support`,
      content: (
        <>
          <p className="max-w-prose">
            In order to create an audiobook with phoneme precision, you first need to find available voices in your language.
            Then you need to set up the credentials.
            Copy the prompt below to AI to find out what voices exist today, and how to set up your account.
          </p>
          <p className="max-w-prose whitespace-pre-wrap rounded-md border border-(--line) bg-(--bg) p-3 text-sm leading-relaxed">{voiceSearch}</p>
          <button
            type="button"
            disabled={!audiobookLanguage}
            onClick={() => copy('voices', voiceSearch)}
            className="rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted) disabled:pointer-events-none disabled:opacity-50"
          >
            {label('voices', 'Copy prompt')}
          </button>
        </>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      <section className="space-y-3">
        <p className="max-w-prose">
          In 2026 you can create audiobooks for free in many languages, with AI, which makes your translations available to people who prefer listening to reading.
        </p>
        <ul className="max-w-prose list-disc space-y-2 pl-5 marker:text-(--accent)">
          <li>The quality is often good enough to make it worth listening to.</li>
          <li>The biggest problem is usually consistency. The same words aren't always pronounced the same, and sometimes not all words are said.</li>
          <li>
            Sanskrit pronunciation can be approximated, but it requires a distinction between words that exist both in Sanskrit and in the translated language.
          </li>
          <li>Gemini TTS below is a good place to start: you give it the text and a prompt, and choose a voice.</li>
          <li>Phonemes, for controlling how words are pronounced, may be added to this software later.</li>
        </ul>
      </section>

      <Collapsible title="Gemini TTS">
        <div className="space-y-4">
          <a
            href={GEMINI_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted)"
          >
            Open Gemini speech generation in Google AI Studio ↗
          </a>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={sentences.length === 0}
              onClick={() => copy('original', originalText(sentences))}
              className="rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted) disabled:pointer-events-none disabled:opacity-50"
            >
              {label('original', `Copy ${originalName(sourceLanguages)} text`)}
            </button>
            <button
              type="button"
              disabled={!translation}
              onClick={() => copy('translation', translation)}
              className="rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted) disabled:pointer-events-none disabled:opacity-50"
            >
              {label('translation', `Copy ${translationName(language)} text`)}
            </button>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-medium">Prompts</h4>
            {PROMPTS.map((p) => {
              const text = p.text(inLanguage)
              return (
                <div key={p.id} className="space-y-2">
                  <p className="text-sm text-(--muted)">{p.title}</p>
                  <div className="flex items-start gap-2">
                    <p className="flex-1 rounded-md border border-(--line) bg-(--bg) p-3 text-sm leading-relaxed">{text}</p>
                    <button
                      type="button"
                      onClick={() => copy(p.id, text)}
                      className="shrink-0 rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted)"
                    >
                      {label(p.id, 'Copy prompt')}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>


          <ul className="max-w-prose list-disc space-y-2 pl-5 marker:text-(--accent)">
            <li>Gemini TTS creates natural, high-quality voices, a few per day for free in 2026.</li>
            <li>You can describe the style, accent, pace and tone in plain language in the prompt, and Gemini follows it. However, not all descriptions produce what you expect, so you need to experiment to get a good prompt.</li>
            <li>It supports many languages. For English it's recommended that you instruct what accent to use (in the prompt).</li>
            <li>Each voice has its own character, so listen to a few before choosing one.</li>
            <li>Sanskrit pronunciation is normally inconsistent (you can use Devanagari). Some words (in any language) are sometimes skipped or replaced.</li>
            <li>If you're having trouble creating and downloading audio, ask AI for help.</li>
          </ul>

          <div className="space-y-2">
            <h4 className="text-sm font-medium">Suggested voices</h4>
            <ul className="flex flex-wrap gap-2">
              {VOICES.map((voice) => (
                <li key={voice.name} className="rounded-full border border-(--line) px-3 py-1 text-sm">
                  {voice.name} <span className="text-(--muted)">{voice.gender}</span>
                </li>
              ))}
            </ul>
            <p className="max-w-prose text-sm leading-relaxed text-(--muted)">Listen to the samples in AI Studio and pick the voice you like best.</p>
          </div>
        </div>
      </Collapsible>

      <Collapsible title="Phoneme Precision">
        <div>
          <p className="max-w-prose pb-5">
            This section is under development.
          </p>
          <div className="space-y-3 pb-5">
            {phonemeSteps.map((step, index) => (
              <Collapsible key={step.title} title={`Step ${index + 1}: ${step.title}`}>
                {step.content}
              </Collapsible>
            ))}
          </div>
          <p className="max-w-prose pb-5">
            Phonemes control how words are pronounced. In 2026 the consistency of AI voices using phonemes is better than Gemini TTS, but the output is still not always as expected.
          </p>
          <p className="max-w-prose pb-5">
            To create better Sanskrit in 2026 (this has been done and tested in practice, and may be added later to this software):
          </p>
          <ul className="max-w-prose list-disc space-y-2 pl-5 marker:text-(--accent)">
            <li>Find a TTS voice that supports phonemes (may or may not exist in your desired language).</li>
            <li>Google TTS has high quality American voices with free tiers which reset every month.</li>
            <li>Amazon Polly has a bilingual voice (English and Hindi) which has quite good Sanskrit pronunciation, but is a bit difficult to understand in English.</li>
            <li>Create a translation system that converts (for example Shrii Shrii Ánandamúrti's Roman Sanskrit) characters and pronunciation rules into phonetic characters (IPA or X-SAMPA).</li>
          </ul>
        </div>
      </Collapsible>

      <NoLanguageDialog open={noLanguage} onClose={() => setNoLanguage(false)} />
    </div>
  )
}
