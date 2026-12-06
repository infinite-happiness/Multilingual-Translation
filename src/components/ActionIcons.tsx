import type { ReactNode } from 'react'

// The outline of the document that the save and export icons have in common.
const DOCUMENT = 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z'

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  )
}

/** A document with a disk label: save the project to its file. */
export const SaveIcon = () => (
  <Icon>
    <path d={DOCUMENT} />
    <path d="M17 21v-8H7v8M7 3v5h8" />
  </Icon>
)

/** A document with an arrow pointing out of it: choose what to export. */
export const ExportIcon = () => (
  <Icon>
    <path d={DOCUMENT} />
    <path d="M7 3v5h8" />
    <path d="M12 11v7" />
    <path d="m9 15 3 3 3-3" />
  </Icon>
)

/** A folder with an arrow pointing out of it: export everything in a folder. */
export const ExportFolderIcon = () => (
  <Icon>
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <path d="M12 10v6" />
    <path d="m9 13 3 3 3-3" />
  </Icon>
)

/** An arrow into a tray: save a file on the computer. */
export const DownloadIcon = () => (
  <Icon>
    <path d="M12 3v12" />
    <path d="m7 10 5 5 5-5" />
    <path d="M5 21h14" />
  </Icon>
)
