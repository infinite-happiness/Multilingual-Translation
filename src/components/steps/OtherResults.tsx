import { useEffect, useMemo, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useStore, type HistoryEntry } from '../../store/useStore'
import { passingSentences } from '../../features/translation/search'
import { plural } from '../../lib/plural'
import { keyOf } from '../../lib/useViewHistory'
import { prepareView, useStepState } from '../../lib/viewState'

/** How many characters the search text needs before the other translations are searched. */
const MIN_QUERY_LENGTH = 3

const longEnough = (query: string) => query.trim().length >= MIN_QUERY_LENGTH

interface Props {
  /** The search text of the current translation. */
  query: string
  commentsOnly: boolean
}

/** The results of the current search in all other translations, folded into one area and grouped by folder. */
export function OtherResults({ query, commentsOnly }: Props) {
  // The list only changes when another translation does, so typing a translation does not search the others again.
  const others = useStore(useShallow((s) => s.history.filter((entry) => entry.id !== s.draft.id)))
  const currentFolder = useStore((s) => s.draft.folder)
  const folders = useStore((s) => s.folders)
  const [open, setOpen] = useStepState('othersOpen', false)
  // The filters the other translations are searched with. When the step is shown they are the current ones, so the area is on the page
  // before the scroll position is restored. Later changes arrive after the results of the current translation are on the screen.
  const [searched, setSearched] = useState({ query, commentsOnly })

  useEffect(() => {
    let timer: number | undefined
    // The frame callback runs before the browser draws, and the timeout set inside it runs after.
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() =>
        setSearched((previous) => (previous.query === query && previous.commentsOnly === commentsOnly ? previous : { query, commentsOnly })),
      )
    })
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [query, commentsOnly])

  const matches = useMemo(() => {
    if (!longEnough(searched.query)) return []
    return others.flatMap((entry) => {
      const count = passingSentences(entry.sentences, searched.query, searched.commentsOnly)?.size ?? 0
      return count ? [{ entry, count }] : []
    })
  }, [others, searched])

  if (!longEnough(query) || matches.length === 0) return null

  const total = matches.reduce((sum, match) => sum + match.count, 0)
  // The current folder comes first, then the other folders in their order and last the translations without a folder.
  const groups = [...new Set([currentFolder, ...folders, ''])]
    .map((folder) => ({ folder, items: matches.filter((match) => match.entry.folder === folder) }))
    .filter((group) => group.items.length > 0)

  // Opens the translation step of another translation at its top, with the filters that gave the results.
  const show = (entry: HistoryEntry) => {
    prepareView(keyOf({ kind: 'step', translation: entry.id, step: 'translate' }), { ...searched })
    const { openEntry, openStep } = useStore.getState()
    openEntry(entry)
    openStep('translate')
  }

  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="max-w-prose rounded-lg border border-(--line) px-4 py-2">
      <summary className="cursor-pointer break-words text-sm font-medium">
        {plural(total, 'result', 'results')} for “{searched.query.trim()}” in {plural(matches.length, 'other translation', 'other translations')}
        {searched.commentsOnly && ', sentences with comments only'}
      </summary>
      <div className="space-y-3 pt-3 pb-2">
        {groups.map(({ folder, items }) => (
          <section key={folder} className="space-y-1">
            <h3 className="text-sm font-medium">{folder || 'No folder'}</h3>
            <ul className="space-y-1">
              {items.map(({ entry, count }) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => show(entry)}
                    className="flex w-full items-center justify-between gap-3 rounded-md border border-(--line) px-3 py-2 text-left text-sm hover:border-(--muted)"
                  >
                    <span className="min-w-0 break-words">{entry.title}</span>
                    <span className="shrink-0 text-(--muted)">{plural(count, 'result', 'results')}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </details>
  )
}
