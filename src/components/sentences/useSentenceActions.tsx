import { useCallback, useMemo, useState } from 'react'
import { useStore } from '../../store/useStore'
import { sentencePrompt } from '../../features/translation/prompts'
import { languageTones } from '../../features/dictionary/tones'
import { entryWord, findWordEntry, hasEnglish } from '../../features/translation/englishForms'
import { copyText } from '../../lib/clipboard'
import { WordDialog } from '../dictionary/WordDialog'
import { NoLanguageDialog } from '../NoLanguageDialog'

/**
 * What an expanded sentence needs besides its values: copying its prompt, opening a word and coloring words. `dialogs` holds the
 * dialogs these actions open and has to be rendered by the component that uses the hook.
 */
export function useSentenceActions() {
  const language = useStore((s) => s.draft.language)
  const sourceLanguages = useStore((s) => s.draft.sourceLanguages)
  const dictionary = useStore((s) => s.dictionaries[s.draft.language])
  const [word, setWord] = useState<string | null>(null)
  // The number of the sentence whose prompt was just copied.
  const [copied, setCopied] = useState<number | null>(null)
  // Whether the dialog that says no language is chosen is shown.
  const [noLanguage, setNoLanguage] = useState(false)
  // The English rules, such as a possessive standing for its base word, only apply to texts in English.
  const english = hasEnglish(sourceLanguages.map((s) => s.name))

  const tones = useMemo(
    () => languageTones(sourceLanguages, language, Object.values(dictionary?.words ?? {}).map((w) => w.language)),
    [sourceLanguages, language, dictionary],
  )
  // The color of a word comes from the language of its dictionary entry. The function only changes with the dictionary, so the sentences
  // that are not edited get the same function again and are not rendered again.
  const originalTone = useCallback(
    (word: string) => {
      const entryLanguage = findWordEntry(dictionary, word, english)?.language.toLowerCase()
      return entryLanguage ? (tones[entryLanguage] ?? null) : null
    },
    [dictionary, tones, english],
  )

  // Opens the entry a clicked word stands for. Like `originalTone`, it only changes with the dictionary.
  const openWord = useCallback((clicked: string) => setWord(entryWord(dictionary, clicked, english)), [dictionary, english])

  // Stays the same function while the language, the source languages and the dictionary do, so the sentences are not rendered again when another one is edited.
  const copyPrompt = useCallback(
    async (n: number, sentence: string) => {
      if (!language) {
        setNoLanguage(true)
        return
      }
      if (!(await copyText(sentencePrompt(language, sourceLanguages, sentence, dictionary)))) return
      setCopied(n)
      window.setTimeout(() => setCopied(null), 2000)
    },
    [language, sourceLanguages, dictionary],
  )

  const dialogs = (
    <>
      <WordDialog word={word} language={language} onClose={() => setWord(null)} />
      <NoLanguageDialog open={noLanguage} onClose={() => setNoLanguage(false)} />
    </>
  )

  return { copied, copyPrompt, openWord, originalTone, dialogs }
}
