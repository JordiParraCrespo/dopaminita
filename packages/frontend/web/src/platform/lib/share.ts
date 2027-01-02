/** Whether this device has a share sheet, as phones do. */
export const hasShareSheet = (): boolean =>
  typeof navigator !== 'undefined' && typeof navigator.share === 'function';

/** Hands a text to the device's share sheet. Closing the sheet is an answer, not a failure. */
export async function shareText(text: string): Promise<void> {
  try {
    await navigator.share({ text });
  } catch (error) {
    if (!(error instanceof DOMException) || error.name !== 'AbortError') throw error;
  }
}
