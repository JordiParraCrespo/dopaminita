// The theme before the first paint, so nobody in the dark is flashed with
// white. The same rule as `packages/frontend/web/src/theme`: what was picked in
// this browser, and what the computer asks for until then. Every extension page
// shares one origin and so one localStorage. A file and not an inline script
// because Manifest V3 forbids those outright.
(() => {
  let stored = null;
  try {
    stored = localStorage.getItem('theme');
  } catch {
    // No storage: the computer decides.
  }
  const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.classList.add(stored === 'dark' || stored === 'light' ? stored : system);
})();
