import wordListUrl from '../data/english-words.txt?url'

// The English words in lowercase; null until the list has been loaded.
let words: Set<string> | null = null
let loading: Promise<void> | null = null

/** Starts loading the English word list in the background. Calling it again does not load the list again, and it never rejects. */
export function loadEnglishWords(): Promise<void> {
  loading ??= (async () => {
    try {
      const start = performance.now()
      const response = await fetch(wordListUrl)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      // The list has one word per line; trimming also handles Windows line endings.
      const list = (await response.text()).split('\n').map((line) => line.trim().toLowerCase())
      words = new Set(list)
      console.info(`English word list: ${words.size} words loaded in ${Math.round(performance.now() - start)} ms`)
    } catch (error) {
      console.warn('The English word list could not be loaded', error)
    }
  })()
  return loading
}

/** Whether the word is in the English word list, or null when the list is not loaded (yet), so the caller can keep its default. */
export function isEnglishWord(word: string): boolean | null {
  return words ? words.has(word.toLowerCase()) : null
}
