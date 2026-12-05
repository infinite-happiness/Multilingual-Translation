import { create } from 'zustand'

/**
 * Why the work is not being saved (or not saved yet):
 * - unavailable: the browser does not give this page storage (a private or sandboxed page, for example)
 * - unreadable: data is stored but could not be read, so nothing is written over it
 * - failed: a write failed (a full storage, for example); it is tried again
 * - file: the project could not be written to its file
 */
export type SaveProblem = 'unavailable' | 'unreadable' | 'failed' | 'file'

interface SaveStatus {
  problem: SaveProblem | null
}

/** Kept apart from the main store, since this is not part of what is saved. */
export const useSaveStatus = create<SaveStatus>()(() => ({ problem: null }))

export const setSaveProblem = (problem: SaveProblem | null) => useSaveStatus.setState({ problem })
