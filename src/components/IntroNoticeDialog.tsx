import { Modal, ModalBody, ModalFooter } from './Modal'
import { CopyIcon } from './CopyIcon'
import { useCopy } from '../lib/useCopy'
// Inlined as a string by Vite when the app is built
import licenseText from '../../LICENSE?raw'

interface Props {
  open: boolean
  onClose: () => void
}

const secondary = 'rounded-md border border-(--line) px-4 py-2 text-sm hover:border-(--muted)'

/** The notice about how work is saved in the browser, followed by the licence. */
export function IntroNoticeDialog({ open, onClose }: Props) {
  const { copy, label } = useCopy<'licence'>()
  const copyLabel = label('licence', 'Copy licence')

  return (
    <Modal open={open} title="Data & Storage Notice" onClose={onClose}>
      <ModalBody>
        <p className="text-sm leading-relaxed">When using this software (MLT), your work will automatically be saved in your browser. Still, always save backups elsewhere.</p>
        <div className="border-t border-(--line) pt-3">
          <h3 className="mb-2 font-medium">Licence</h3>
          <pre className="max-h-48 overflow-auto text-xs whitespace-pre-wrap text-(--muted)">{licenseText}</pre>
        </div>
      </ModalBody>
      <ModalFooter>
        <button type="button" onClick={() => copy('licence', licenseText)} className={`${secondary} inline-flex items-center gap-2`}>
          <CopyIcon copied={copyLabel === 'Copied'} />
          {copyLabel}
        </button>
        <button type="button" onClick={onClose} className={secondary}>
          Close
        </button>
      </ModalFooter>
    </Modal>
  )
}
