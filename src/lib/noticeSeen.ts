import { useCallback, useState } from 'react'

const KEY = 'mlt-intro-notice-seen'

// Storage can be blocked by the browser, in which case the notice counts as not seen.
function readSeen(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/**
 * Whether the intro notice has been opened before, remembered in the browser. This is a setting of the browser and not
 * part of the project data, so it is not exported or saved and a new project leaves it alone.
 */
export function useIntroNoticeSeen() {
  const [seen, setSeen] = useState(readSeen)

  const markSeen = useCallback(() => {
    setSeen(true)
    try {
      localStorage.setItem(KEY, '1')
    } catch {
      // Without storage the flag only lasts until the page is reloaded.
    }
  }, [])

  return [seen, markSeen] as const
}
