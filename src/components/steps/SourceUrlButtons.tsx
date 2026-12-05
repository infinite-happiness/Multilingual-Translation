import { isWebAddress } from '../../features/translation/publishing'
import { useCopy } from '../../lib/useCopy'
import { CopyIcon } from '../CopyIcon'
import { OpenIcon } from '../OpenIcon'

const iconButton =
  'shrink-0 rounded-md border border-(--line) p-2 text-(--muted) hover:border-(--muted) hover:text-(--text) focus-visible:outline-2 focus-visible:outline-(--accent) disabled:opacity-40 disabled:hover:border-(--line) disabled:hover:text-(--muted)'

/**
 * The Open and Copy buttons of a source text URL. Only a web address can be opened, since a browser does not open local files,
 * so Copy is the way to use a local path.
 */
export function SourceUrlButtons({ value }: { value: string }) {
  const { copy, label } = useCopy<'url'>()
  const url = value.trim()
  const web = isWebAddress(url)

  return (
    <>
      <button
        type="button"
        disabled={!web}
        onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}
        title={web ? 'Open in a new tab' : 'Only a web address can be opened. Use Copy for a local path.'}
        aria-label="Open the source text URL in a new tab"
        className={iconButton}
      >
        <OpenIcon />
      </button>
      <button type="button" disabled={!url} onClick={() => copy('url', url)} title="Copy" aria-label="Copy the source text URL" className={iconButton}>
        <CopyIcon copied={label('url', '') === 'Copied'} />
      </button>
    </>
  )
}
