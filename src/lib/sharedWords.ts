import wordListUrl from '../data/sanskrit-english-shared-words.txt?url'

// The words that English and Sanskrit share, in lowercase; null until the list has been loaded.
let words: Set<string> | null = null
let loading: Promise<void> | null = null

/** Starts loading the list of shared words in the background. Calling it again does not load the list again, and it never rejects. */
export function loadSharedWords(): Promise<void> {
  loading ??= (async () => {
    try {
      const response = await fetch(wordListUrl)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      // The list has one word per line; trimming also handles Windows line endings.
      words = new Set((await response.text()).split('\n').map((line) => line.trim().toLowerCase()))
    } catch (error) {
      console.warn('The list of words shared by English and Sanskrit could not be loaded', error)
    }
  })()
  return loading
}

/** Whether English and Sanskrit share the word, or null when the list is not loaded. */
export function isSharedWord(word: string): boolean | null {
  return words ? words.has(word.toLowerCase()) : null
}
