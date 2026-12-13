type Host = { use: (name: string) => Promise<{ save: (file: { filename: string; data: string }) => Promise<unknown> } | null> }

/** Preview only: the sandboxed preview ignores plain download links, so the file goes through the host's download prompt. */
async function offerInPreview(filename: string, data: string) {
  const host = (window as unknown as { claude?: Host }).claude
  const downloads = await host?.use('downloads')
  await downloads?.save({ filename, data }).catch(() => undefined)
}

// The browser's file dialog is not part of the standard typings yet, so the parts used here are described below.
interface FileWriter {
  write: (data: string) => Promise<void>
  close: () => Promise<void>
}

/** A file that the user chose in the browser's file dialog. The browser can keep it between visits, but asks permission to write to it again. */
export interface FileTarget {
  name: string
  createWritable: () => Promise<FileWriter>
  /** Reads the file; every file that the browser's file dialog gives access to has it. */
  getFile?: () => Promise<File>
  queryPermission?: (options: { mode: 'readwrite' }) => Promise<PermissionState>
  requestPermission?: (options: { mode: 'readwrite' }) => Promise<PermissionState>
}

type FilePicker = (options: { suggestedName: string; types: { description: string; accept: Record<string, string[]> }[] }) => Promise<FileTarget>

type OpenFilePicker = (options: { types: { description: string; accept: Record<string, string[]> }[] }) => Promise<(FileTarget & { getFile: () => Promise<File> })[]>

/** A kind of file that can be saved: how the file dialog describes it, its MIME type and its extension. */
export interface FileKind {
  description: string
  mime: string
  extension: string
}

export const JSON_FILE: FileKind = { description: 'JSON file', mime: 'application/json', extension: '.json' }
export const TSV_FILE: FileKind = { description: 'TSV file', mime: 'text/tab-separated-values', extension: '.tsv' }

/**
 * Whether the browser has a file dialog that gives access to the chosen file, so that the file can be written again later.
 * Only Chromium based browsers have one, and not inside a frame or the preview.
 */
export const canChooseFile = () => !__PREVIEW__ && typeof (window as unknown as { showSaveFilePicker?: FilePicker }).showSaveFilePicker === 'function'

/**
 * Asks the user for a file in the browser's file dialog, which starts with `suggestedName`. Resolves to the file, to null when
 * the user closed the dialog without choosing one, and to undefined when the dialog cannot be used here (the browser has none, or
 * the page is not allowed to open it). Has to be called while handling a click, since browsers only open the dialog for something
 * the user did.
 */
export async function chooseFile(suggestedName: string, kind: FileKind = JSON_FILE): Promise<FileTarget | null | undefined> {
  const picker = (window as unknown as { showSaveFilePicker?: FilePicker }).showSaveFilePicker
  if (__PREVIEW__ || !picker) return undefined
  try {
    return await picker.call(window, { suggestedName, types: [{ description: kind.description, accept: { [kind.mime]: [kind.extension] } }] })
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError' ? null : undefined
  }
}

/** A file that the user chose to open: its content, and the file itself where the browser gives access to it, so that it can be written again. */
export interface OpenedFile {
  file: File
  target?: FileTarget
}

/**
 * Asks the user for a file to open in the browser's file dialog. Resolves to the file, to null when the user closed the dialog
 * without choosing one, and to undefined when the dialog cannot be used here, in which case a file input has to be used instead.
 * Has to be called while handling a click, since browsers only open the dialog for something the user did.
 */
export async function chooseFileToOpen(kind: FileKind = JSON_FILE): Promise<OpenedFile | null | undefined> {
  const picker = (window as unknown as { showOpenFilePicker?: OpenFilePicker }).showOpenFilePicker
  if (__PREVIEW__ || !picker) return undefined
  try {
    const [target] = await picker.call(window, { types: [{ description: kind.description, accept: { [kind.mime]: [kind.extension] } }] })
    return { file: await target.getFile(), target }
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError' ? null : undefined
  }
}

/** Replaces the content of a file. */
export async function writeText(file: FileTarget, text: string): Promise<void> {
  const writer = await file.createWritable()
  await writer.write(text)
  await writer.close()
}

/** Starts a normal download, which browsers handle in their own way: some ask where to save the file, others do not. */
export async function downloadText(filename: string, text: string, kind: FileKind = JSON_FILE): Promise<void> {
  if (__PREVIEW__) {
    await offerInPreview(filename, text)
    return
  }
  const url = URL.createObjectURL(new Blob([text], { type: kind.mime }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  // The browser has read the file long before this.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export interface SavedFile {
  /** The name the user gave the file in the file dialog. Unknown when the browser handled the download itself. */
  name?: string
}

/**
 * Lets the user save text as a file of the given kind (JSON unless stated otherwise). Where the browser has a file dialog the user chooses the name and the place,
 * and `suggestedName` is only the name the dialog starts with. Elsewhere the file is downloaded. Resolves to null when
 * the user closed the file dialog without choosing a file, and rejects when the file could not be written.
 * Has to be called while handling a click, since browsers only open their file dialog for something the user did.
 */
export async function saveTextAs(suggestedName: string, text: string, kind: FileKind = JSON_FILE): Promise<SavedFile | null> {
  const file = await chooseFile(suggestedName, kind)
  if (file === null) return null
  if (file) {
    await writeText(file, text)
    return { name: file.name }
  }
  await downloadText(suggestedName, text, kind)
  return {}
}
