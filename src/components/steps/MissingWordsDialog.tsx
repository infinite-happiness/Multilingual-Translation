import { useEffect, useState } from 'react'
import { useStore } from '../../store/useStore'
import { displayWord, findEntry, wordKey } from '../../features/dictionary/types'
import { groupWords, missingWords, type MissingWord } from '../../features/translation/missingWords'
import { hasEnglish, isEnglishForm, isListed } from '../../features/translation/englishForms'
import { sameLanguage } from '../../features/translation/languages'
import { isEnglishWord, loadEnglishWords } from '../../lib/englishWords'
import { isSharedWord, loadSharedWords } from '../../lib/sharedWords'
import { Modal, ModalBody, ModalFooter } from '../Modal'
import { WordDialog } from '../dictionary/WordDialog'
import { secondaryButton } from '../dictionary/styles'

/** A set of texts that can be searched. */
export interface SearchScope {
  /** The sentences of the original texts. */
  sentences: string[]
  /** The names of the source languages of those texts. */
  sources: string[]
}

interface Props {
  open: boolean
  onClose: () => void
  /** The target language, whose dictionary is searched and added to. */
  language: string
  translation: SearchScope
  /** The texts of the whole folder; left out when the translation is not in a folder. */
  folder?: SearchScope
}

/** Dialog that lists the words of the original texts that are not in the dictionary, so they can be added. */
export function MissingWordsDialog({ open, onClose, ...content }: Props) {
  // The word whose dictionary entry is open for editing.
  const [editing, setEditing] = useState<string | null>(null)

  return (
    <>
      <Modal open={open} title="Words not in dictionary" onClose={onClose} wide>
        <MissingWordList {...content} onEdit={setEditing} />
        <ModalFooter>
          <button type="button" onClick={onClose} className={secondaryButton}>
            Close
          </button>
        </ModalFooter>
      </Modal>
      {/* Next to the list dialog rather than inside it, so closing the word does not close the list. */}
      <WordDialog word={editing} language={content.language} onClose={() => setEditing(null)} />
    </>
  )
}

type ListProps = Pick<Props, 'language' | 'translation' | 'folder'> & { onEdit: (word: string) => void }

/** The content of the dialog, mounted only while it is open, so every opening starts a new search. */
function MissingWordList({ language, translation, folder, onEdit }: ListProps) {
  const dictionary = useStore((s) => s.dictionaries[language])
  const saveWord = useStore((s) => s.saveWord)
  // The search uses the dictionary as it was when the dialog opened, so added words stay listed until it is closed.
  const [searched] = useState(() => useStore.getState().dictionaries[language])
  const [wholeFolder, setWholeFolder] = useState(false)
  const [selected, setSelected] = useState('')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    Promise.all([loadEnglishWords(), loadSharedWords()]).then(() => setLoaded(true))
  }, [])

  if (!loaded) {
    return (
      <ModalBody>
        <p className="text-(--muted)">Loading word lists…</p>
      </ModalBody>
    )
  }

  const scope = wholeFolder && folder ? folder : translation
  const isEnglish = (word: string) => isEnglishForm(word) === true
  const isShared = (word: string) => isListed(word, (listed) => isSharedWord(listed) === true)
  const { groups, common } = groupWords(
    missingWords(scope.sentences, searched, hasEnglish(scope.sources)),
    scope.sources,
    isEnglish,
    isShared,
  )
  const group = groups.find((g) => g.name === selected) ?? groups[0]
  // English can always be chosen, followed by the other source languages.
  const addLanguages = [
    scope.sources.find((source) => sameLanguage(source, 'English')) ?? 'English',
    ...scope.sources.filter((source) => !sameLanguage(source, 'English')),
  ]

  const add = ({ word, capitalized }: MissingWord, wordLanguage: string) =>
    saveWord(language, dictionary?.fields ?? [], { word, capitalized, language: wordLanguage, translations: [], custom: {} })

  const toggle = (active: boolean) => (active ? 'rounded-md border border-(--accent) px-3 py-2 text-sm text-(--accent)' : secondaryButton)
  // The lists have finished loading here, so no answer for a word means that the English list failed to load.
  const englishFailed = isEnglishWord('') === null

  return (
    <ModalBody>
      {folder && (
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={!wholeFolder} onClick={() => setWholeFolder(false)} className={toggle(!wholeFolder)}>
            This translation
          </button>
          <button type="button" aria-pressed={wholeFolder} onClick={() => setWholeFolder(true)} className={toggle(wholeFolder)}>
            Whole folder
          </button>
        </div>
      )}
      {groups.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <button key={g.name} type="button" aria-pressed={g === group} onClick={() => setSelected(g.name)} className={toggle(g === group)}>
              {g.name} ({g.words.length})
            </button>
          ))}
        </div>
      )}
      {englishFailed && (
        <p className="text-sm text-(--tone-red)">The English word list could not be loaded, so English words are not recognized. Reload the page to try again.</p>
      )}
      {common.size > 0 && (
        <p className="text-sm text-(--muted)">
          Words in <span className="text-(--tone-teal)">this color</span> are shared by English and Sanskrit.
        </p>
      )}
      {group.words.length === 0 ? (
        <p className="text-(--muted)">No words are missing here.</p>
      ) : (
        <ul className="divide-y divide-(--line)">
          {group.words.map((missing) => {
            const shown = displayWord(missing)
            const entry = findEntry(dictionary, missing.word)
            return (
              <li key={wordKey(missing.word)} className="flex flex-wrap items-center gap-2 py-2">
                <span className={`min-w-0 flex-1 font-medium break-words ${common.has(wordKey(missing.word)) ? 'text-(--tone-teal)' : ''}`}>{shown}</span>
                {entry ? (
                  <span className="text-sm text-(--tone-green)">{entry.language ? `Added as ${entry.language}` : 'Added'}</span>
                ) : (
                  addLanguages.map((name) => (
                    <button key={name} type="button" onClick={() => add(missing, name)} className={secondaryButton}>
                      Add as {name}
                    </button>
                  ))
                )}
                <button type="button" onClick={() => onEdit(shown)} aria-label={`Edit ${shown}`} className={secondaryButton}>
                  Edit
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </ModalBody>
  )
}
