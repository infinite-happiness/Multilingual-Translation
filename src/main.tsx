import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './app/App'
import { startStorage } from './storage/persistence'
import { startProject } from './storage/projectFile'
import { loadEnglishWords } from './lib/englishWords'

// The English word list loads in the background, so the first render does not wait for it.
void loadEnglishWords()

// The saved data is loaded before the first render, so the page never shows an empty state first.
// Changes are only tracked from then on, since loading the data is not a change.
startStorage()
  .then(startProject)
  .then(() =>
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  )
