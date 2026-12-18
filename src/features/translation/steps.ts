export type StepKey =
  | 'intro' | 'title' | 'folder' | 'language' | 'text' | 'sentences' | 'prompt' | 'translate' | 'errors' | 'final' | 'backup' | 'print' | 'audiobook'

export interface StepDef {
  key: StepKey
  title: string
  /** When true the step works on the sentences, so it can only be opened once the text has been split into sentences. */
  needsText?: boolean
}

/** The order of this list is the order of the steps; displayed numbers are derived from it. */
export const STEPS: readonly StepDef[] = [
  { key: 'intro', title: 'Introduction' },
  { key: 'folder', title: 'Folder' },
  { key: 'title', title: 'Title' },
  { key: 'language', title: 'Languages' },
  { key: 'text', title: 'Paste the text' },
  { key: 'sentences', title: 'Sentences', needsText: true },
  // Parked: the translation prompt step. Restore this line and add its component in App.tsx to bring it back.
  // { key: 'prompt', title: 'Translation prompt' },
  { key: 'translate', title: 'Sentence-by-sentence translation', needsText: true },
  { key: 'errors', title: 'Error check', needsText: true },
  { key: 'final', title: 'Final text', needsText: true },
  { key: 'backup', title: 'Backup' },
  { key: 'print', title: 'Print layout', needsText: true },
  { key: 'audiobook', title: 'Audiobook' },
]

/** The key of the step that follows the given one, if there is one. */
export const nextStep = (key: StepKey): StepKey | undefined => STEPS[STEPS.findIndex((s) => s.key === key) + 1]?.key
