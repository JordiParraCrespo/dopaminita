/** A notification in finished words. */
export interface Note {
  title: string;
  body: string;
  /** What opens when it is tapped. */
  url: string;
  /** Two notes with one tag are one notification: the later replaces the earlier. */
  tag: string;
}
