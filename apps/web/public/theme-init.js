// The theme before the first paint, so nobody in the dark is flashed with
// white. The same rule as `packages/frontend/web/src/theme`: what this device
// picked, and what it asks for until then. A file and not an inline script
// because the page is served under `script-src 'self'` (nginx.conf).
(() => {
  let stored = null;
  try {
    stored = localStorage.getItem('theme');
  } catch {
    // No storage: the device decides.
  }
  const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.classList.add(stored === 'dark' || stored === 'light' ? stored : system);
})();
