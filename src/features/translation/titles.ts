import type { HistoryEntry } from '../../store/useStore'

const normalized = (text: string) => text.trim().toLowerCase()

/** The translation in the folder that has the title. An empty folder name means no folder. Case and surrounding spaces are ignored. */
export const findTitled = (history: HistoryEntry[], folder: string, title: string): HistoryEntry | undefined =>
  history.find((h) => normalized(h.folder) === normalized(folder) && normalized(h.title) === normalized(title))

/**
 * Whether another translation in the folder already has the title. An empty folder name means no folder, so titles of
 * translations without a folder must differ too. Case and surrounding spaces are ignored, as they are for folder names.
 */
export const titleTaken = (history: HistoryEntry[], id: string, folder: string, title: string): boolean =>
  normalized(title) !== '' &&
  history.some((h) => h.id !== id && normalized(h.folder) === normalized(folder) && normalized(h.title) === normalized(title))
