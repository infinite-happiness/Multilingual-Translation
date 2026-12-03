/** A sentence of one list and a sentence of the other list that have the same original text, given as positions in their lists. */
export interface Pair {
  mine: number
  imported: number
}

/** Above this many cells the exact comparison is replaced by a faster one that may pair fewer sentences. */
const MAX_CELLS = 4_000_000

// Whitespace differences do not make a sentence another sentence.
const normalized = (original: string) => original.replace(/\s+/g, ' ').trim()

// The longest series of sentences that both lists have in the same order (the longest common subsequence), by its pairs.
function exactPairs(a: string[], b: string[], aFrom: number, aTo: number, bFrom: number, bTo: number): Pair[] {
  const rows = aTo - aFrom
  const columns = bTo - bFrom
  const width = columns + 1
  // The cell at row i and column j holds how many sentences can be paired among the sentences from i and j on.
  const table = new Uint32Array((rows + 1) * width)
  for (let i = rows - 1; i >= 0; i--) {
    for (let j = columns - 1; j >= 0; j--) {
      table[i * width + j] =
        a[aFrom + i] === b[bFrom + j] ? table[(i + 1) * width + j + 1] + 1 : Math.max(table[(i + 1) * width + j], table[i * width + j + 1])
    }
  }
  const pairs: Pair[] = []
  let i = 0
  let j = 0
  while (i < rows && j < columns) {
    if (a[aFrom + i] === b[bFrom + j]) {
      pairs.push({ mine: aFrom + i, imported: bFrom + j })
      i++
      j++
    } else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) i++
    else j++
  }
  return pairs
}

// Pairs each sentence of the second list with the next sentence of the first list that has the same text, going through both once.
function quickPairs(a: string[], b: string[], aFrom: number, aTo: number, bFrom: number, bTo: number): Pair[] {
  const positions = new Map<string, number[]>()
  for (let i = aFrom; i < aTo; i++) {
    const list = positions.get(a[i])
    if (list) list.push(i)
    else positions.set(a[i], [i])
  }
  const pairs: Pair[] = []
  let next = aFrom
  for (let j = bFrom; j < bTo; j++) {
    const found = positions.get(b[j])?.find((i) => i >= next)
    if (found !== undefined) {
      pairs.push({ mine: found, imported: j })
      next = found + 1
    }
  }
  return pairs
}

/**
 * Pairs the sentences of two lists by their original text, keeping the order of both lists, so that the sentences that
 * are only in one of the lists stand out. The lists are usually the same except for a few changes, so only the part
 * between the identical start and the identical end is compared in detail.
 */
export function alignSentences(mine: string[], imported: string[]): Pair[] {
  const a = mine.map(normalized)
  const b = imported.map(normalized)

  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let endA = a.length
  let endB = b.length
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--
    endB--
  }

  const pairs: Pair[] = []
  for (let i = 0; i < start; i++) pairs.push({ mine: i, imported: i })
  if (endA > start && endB > start) {
    const compare = (endA - start) * (endB - start) <= MAX_CELLS ? exactPairs : quickPairs
    for (const pair of compare(a, b, start, endA, start, endB)) pairs.push(pair)
  }
  for (let k = 0; k < a.length - endA; k++) pairs.push({ mine: endA + k, imported: endB + k })
  return pairs
}
