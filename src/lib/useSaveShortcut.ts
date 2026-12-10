import { useEffect } from 'react'
import { hasContent } from '../features/transfer/export'
import { saveProject, saveProjectAs } from '../storage/projectFile'
import { useStore } from '../store/useStore'

// The key that produces "s", or the key in the S position on layouts without Latin letters, such as Cyrillic ones.
const isSaveKey = (event: KeyboardEvent) =>
  event.key.toLowerCase() === 's' || (event.code === 'KeyS' && !/^[a-z]$/i.test(event.key))

/** Makes Ctrl+S (Cmd+S on a Mac) work like the Save project button, and with Shift like the Save project as button. */
export function useSaveShortcut() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || !isSaveKey(event)) return
      // Keeps the browser from saving the page itself.
      event.preventDefault()
      // A held key saves once, and the sidebar buttons cannot be reached while a dialog is open.
      if (event.repeat || document.querySelector('dialog[open]')) return

      // Some fields only store their value when they lose focus, so the focused field is left before the project is read.
      const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null
      focused?.blur()
      if (hasContent(useStore.getState())) void (event.shiftKey ? saveProjectAs() : saveProject())
      if (focused?.isConnected) focused.focus({ preventScroll: true })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
