import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './app/App'
import { startStorage } from './storage/persistence'
import { restoreProjectFile } from './storage/projectFile'

// The saved data is loaded before the first render, so the page never shows an empty state first.
Promise.all([startStorage(), restoreProjectFile()]).then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
)
