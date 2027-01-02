/** The page of a guardian, on the same site as this one. */
export const guardianPageUrl = (guardianId: string) =>
  new URL(`/g/${guardianId}`, window.location.origin).href;
