/**
 * Tabs, windows and the extension's own pages, as the rest of the code needs
 * them.
 */

/** Where Chrome lists and edits every extension's shortcuts. */
export const SHORTCUTS_URL = 'chrome://extensions/shortcuts';

/** Chrome's page about this extension, with the switch for Incognito on it. */
export const aboutUrl = () => `chrome://extensions/?id=${chrome.runtime.id}`;

export async function openOptions(): Promise<void> {
  await chrome.runtime.openOptionsPage();
}

export async function openUrl(url: string): Promise<void> {
  await chrome.tabs.create({ url });
}

const pageOf = (url: string) => url.split('#')[0];

/** Brings the tab that is on this page to the front, or opens one. What follows the `#` is not the page. */
export async function showPage(url: string): Promise<void> {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ['TAB' as chrome.runtime.ContextType],
  });
  const open = contexts.find(
    ({ documentUrl }) => documentUrl && pageOf(documentUrl) === pageOf(url),
  );
  if (!open) {
    await openUrl(url);
    return;
  }
  await chrome.tabs.update(open.tabId, { active: true });
  await chrome.windows.update(open.windowId, { focused: true });
}

/** The keys bound to one of the manifest's `commands`, as Chrome prints them; empty if unbound. */
export async function shortcutFor(command: string): Promise<string> {
  const commands = await chrome.commands.getAll();
  return commands.find((entry) => entry.name === command)?.shortcut ?? '';
}
