/** Where something of this site is, for whoever reads it from outside. */
export const absoluteUrl = (path: string) => new URL(path, import.meta.env.SITE).href;
