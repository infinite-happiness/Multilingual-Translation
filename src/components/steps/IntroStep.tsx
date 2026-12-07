import { useStore } from '../../store/useStore'
import { focusOpenStep } from '../../lib/scroll'
import { PlayIcon } from './BarIcons'
import { BarButton, StepActions } from './StepBar'
// Inlined as a string by Vite when the app is built
import licenseText from '../../../LICENSE?raw'

export function IntroStep() {
  const confirmIntro = useStore((s) => s.confirmIntro)

  const start = () => {
    confirmIntro()
    focusOpenStep()
  }

  return (
    <div className="space-y-4">
      <aside className="space-y-3 rounded-lg border border-(--accent) bg-(--raised) p-4">
        <p>When using this software, your work will automatically be saved in your browser. Still, always save backups elsewhere.</p>
        <div className="border-t border-(--line) pt-3">
          <h3 className="mb-2 font-medium">Licence</h3>
          <pre className="max-h-48 overflow-auto text-xs whitespace-pre-wrap text-(--muted)">{licenseText}</pre>
        </div>
      </aside>

      <div className="flex items-center justify-between text-(--muted)">
        <p>Namaskar 🙏</p>
        <p>v{__BUILD_DATE__} alpha</p>
      </div>
      <h2 className="text-2xl font-semibold">MLT - AI Optimized Multilingual Translation</h2>
      <p>AI can certainly be used for translation, but at the same time there are some pitfalls to avoid, in order to make the translations high quality,</p>

      <section className="rounded-lg border border-(--line) p-4">
        <h3 className="-mx-4 -mt-4 mb-4 rounded-t-lg border-b border-(--line) bg-(--raised) px-4 py-2 font-medium">Pitfalls</h3>
        <p className="mb-3 max-w-prose">If you translate a whole chapter or discourse at once with AI in 2026, these problems are likely to occur:</p>
        <ul className="max-w-prose list-disc space-y-2 pl-5 marker:text-(--accent)">
          <li>
            in general, you can't expect the translation to be acceptable quality by itself;
          </li>
          <li>
            the same word may not be translated the same way throughout the chapter/discourse, and even if it is, it may not be translated the same
            way in the next chapter/discourse;
          </li>
          <li>
            when translating a word it's not only about finding the right word, but also about grammatical rules, for example if a Sanskrit
            word needs a gender (or den/det in Swedish) in the translated language, AI may not be consistent about the gender;
          </li>
          <li>in a bad case AI may even forget sentences, leaving some out completely.</li>
        </ul>
      </section>

      <section className="rounded-lg border border-(--line) p-4">
        <h3 className="-mx-4 -mt-4 mb-4 rounded-t-lg border-b border-(--line) bg-(--raised) px-4 py-2 font-medium">Sentence-by-sentence</h3>
        <p className="max-w-prose">
          For high quality translation, the solution is to translate sentence-by-sentence. This way you ask AI to help you with each sentence
          individually, providing multiple options for difficult terms.
        </p>
      </section>

      <section className="rounded-lg border border-(--line) p-4">
        <h3 className="-mx-4 -mt-4 mb-4 rounded-t-lg border-b border-(--line) bg-(--raised) px-4 py-2 font-medium">Efficiency</h3>
        <p className="max-w-prose">
          The purpose of this software, MLT, is to save time. Even if it takes some time to learn, it should save time once you learn it.
          When using MLT the work that AI has to do is separated from what the computer can do by itself.
          The result is that you can use the AI less for each chapter, so you will save AI credits for doing other work.
        </p>
      </section>

      <section className="rounded-lg border border-(--line) p-4">
        <h3 className="-mx-4 -mt-4 mb-4 rounded-t-lg border-b border-(--line) bg-(--raised) px-4 py-2 font-medium">Dictionary</h3>
        <p className="max-w-prose">
          Furthermore, MLT helps you create a dictionary, so that you can keep track of how words are translated throughout multiple
          discourses/chapters/books (including grammatical rules).
        </p>
      </section>

      <section className="rounded-lg border border-(--line) p-4">
        <h3 className="-mx-4 -mt-4 mb-4 rounded-t-lg border-b border-(--line) bg-(--raised) px-4 py-2 font-medium">Glossary</h3>
        <p className="max-w-prose">
          MLT even creates a glossary of selected words belonging to a discourse/chapter/book.
        </p>
      </section>

      <section className="rounded-lg border border-(--line) p-4">
        <h3 className="-mx-4 -mt-4 mb-4 rounded-t-lg border-b border-(--line) bg-(--raised) px-4 py-2 font-medium">Backups</h3>
        <p className="max-w-prose">MLT also helps with backups, since one should always keep multiple backups of important work.</p>
      </section>

      <section className="rounded-lg border border-(--line) p-4">
        <h3 className="-mx-4 -mt-4 mb-4 rounded-t-lg border-b border-(--line) bg-(--raised) px-4 py-2 font-medium">Audiobooks</h3>
        <p className="max-w-prose">In 2026 you can create audiobooks for free in many languages. MLT helps you with that.</p>
      </section>

      <StepActions main={<BarButton variant="primary" label="Start translating" icon={<PlayIcon />} onClick={start} />} />
    </div>
  )
}

/*

Namaskar!
Since I started translating Baba's books into Swedish with Didi Ananda Samprajina, I've worked out an optimized method for maximum utilization of AI, translating into other languages as well.
I hope this will inspire more people to translate Baba's book into new languages.

AI can certainly be used for translation, but at the same time there are some pitfalls to avoid, in order to make the translations high quality,
  PitfallsIf you translate a whole chapter or discourse at once with AI in 2026, these problems are likely to occur: - the same word may not be translated the same way throughout the chapter / discourse, and even if it is, it may not be translated the same way in the next chapter / discourse - when translating a word it's not only about finding the right word, but may also include grammatical rules, for example if a Sanskrit word needs a gender (or den/det in Swedish) in the translated language, AI may not be consistent about the gender- in a bad case AI may even forget sentences, leaving them out completely
Sentence by sentenceFor high quality translation, the solution is to translate sentence by sentence.This way you ask AI to help you with each sentence individually, providing multiple options for difficult terms(which the software helps you with).
  DictionaryFurthermore, the software helps you create a dictionary, so that you can keep track of how words are translated throughout multiple discourses / books(including grammatical rules).
GlossaryThe software even creates a glossary of the Sanskrit words added to the dictionary, which can be added to discourses or Baba's books.
BackupsThe software also helps with backups, since one should always keep multiple backups of important work.
AudiobooksAudiobooks can be made for free in 2026, but the biggest problem is always Sanskrit pronunciation.Still, it's a way to make the translations available to people who won't read text.Sanskrit pronunciation can be approximated, but it requires a distinction between words that exist both in Sanskrit and the translated language.This feature may be added to the software later.
The software is hosted for free on github(so that it doesn't need anyone to pay for a server to keep working):https://infinite-happiness.github.io/Multilingual-Translation

*/
