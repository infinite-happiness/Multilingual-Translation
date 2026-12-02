const SOURCE_URL = 'https://github.com/infinite-happiness/Multilingual-Translation'
const WEBSITE_URL = 'https://infinite-happiness.github.io/Multilingual-Translation'
const FASTING_CALENDAR_URL = 'https://infinite-happiness.github.io/Ananda-Marga-Fasting-Calendar/'

// Static files from public/, resolved against the configured base so they also work with the relative build base.
const WEBSITE_ICON = `${import.meta.env.BASE_URL}icon.svg`
const FASTING_CALENDAR_ICON = `${import.meta.env.BASE_URL}icons/ananda-marga-fasting-calendar.png`

const link =
  'flex flex-col items-center gap-1 rounded p-1 text-xs text-(--muted) opacity-60 transition hover:text-(--text) hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-(--accent)'

/** A quiet footer at the end of the main area: website links on the left, the source code link and version on the right. */
export function Footer() {
  return (
    <footer className="mx-auto mt-10 flex max-w-3xl items-start justify-between gap-3">
      <nav aria-label="Websites" className="flex gap-3">
        <a href={WEBSITE_URL} target="_blank" rel="noopener noreferrer" title="Website" className={link}>
          <img src={WEBSITE_ICON} alt="" className="size-5" />
          <span>Translation</span>
        </a>
        <a href={FASTING_CALENDAR_URL} target="_blank" rel="noopener noreferrer" title="Fasting Calendar" className={link}>
          <img src={FASTING_CALENDAR_ICON} alt="" className="size-5" />
          <span>Fasting</span>
        </a>
      </nav>
      <div className="flex flex-col items-end gap-1">
        <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer" title="Source code on GitHub" className={link}>
          <svg viewBox="0 0 16 16" className="size-5" fill="currentColor" aria-hidden>
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
          </svg>
          <span>GitHub</span>
        </a>
        <p className="text-sm text-(--muted)">
          v{__BUILD_DATE__}
        </p>
      </div>
    </footer>
  )
}
