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
interface PickedFile {
  name: string
  createWritable: () => Promise<FileWriter>
}
type FilePicker = (options: { suggestedName: string; types: { description: string; accept: Record<string, string[]> }[] }) => Promise<PickedFile>

// Starts a normal download, which browsers handle in their own way: some ask where to save the file, others do not.
function download(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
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
 * Lets the user save text as a JSON file. Where the browser has a file dialog the user chooses the name and the place,
 * and `suggestedName` is only the name the dialog starts with. Elsewhere the file is downloaded. Resolves to null when
 * the user closed the file dialog without choosing a file, and rejects when the file could not be written.
 * Has to be called while handling a click, since browsers only open their file dialog for something the user did.
 */
export async function saveTextAs(suggestedName: string, text: string): Promise<SavedFile | null> {
  if (__PREVIEW__) {
    await offerInPreview(suggestedName, text)
    return {}
  }

  const picker = (window as unknown as { showSaveFilePicker?: FilePicker }).showSaveFilePicker
  if (picker) {
    let file: PickedFile | undefined
    try {
      file = await picker.call(window, { suggestedName, types: [{ description: 'JSON file', accept: { 'application/json': ['.json'] } }] })
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return null
      // The page may not be allowed to open the file dialog (inside a frame, for example), so it downloads instead.
    }
    if (file) {
      const writer = await file.createWritable()
      await writer.write(text)
      await writer.close()
      return { name: file.name }
    }
  }

  download(suggestedName, text)
  return {}
}
