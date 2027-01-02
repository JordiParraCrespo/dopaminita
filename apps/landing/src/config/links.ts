const { app, iphone, chrome } = __ADDRESSES__;

const inApp = (path: string) => new URL(path, app).href;

export const links = {
  start: inApp('/register'),
  signIn: inApp('/login'),
  privacy: inApp('/privacy'),
  terms: inApp('/terms'),
  /** Null until each store has it: a button to nowhere is worse than none. */
  iphone,
  chrome,
};
