/** What Dopaminita can be doing. */
export type Mood = 'guard' | 'ask' | 'wait' | 'open' | 'asleep' | 'no' | 'idle';

/** One clip in the sizes it is drawn at. */
export interface Clip {
  /** Moves; for a mascot that fills a card. */
  large: string;
  /** Moves; for a mascot in a circle. */
  small: string;
  /** Does not move; for a reader who asked for less motion. */
  still: string;
}

// Written out because a bundler only follows addresses it can read.
export const dopaminita: Record<Mood, Clip> = {
  guard: {
    large: new URL('../assets/dopaminita/guard.webp', import.meta.url).href,
    small: new URL('../assets/dopaminita/guard-small.webp', import.meta.url).href,
    still: new URL('../assets/dopaminita/guard-still.webp', import.meta.url).href,
  },
  ask: {
    large: new URL('../assets/dopaminita/ask.webp', import.meta.url).href,
    small: new URL('../assets/dopaminita/ask-small.webp', import.meta.url).href,
    still: new URL('../assets/dopaminita/ask-still.webp', import.meta.url).href,
  },
  wait: {
    large: new URL('../assets/dopaminita/wait.webp', import.meta.url).href,
    small: new URL('../assets/dopaminita/wait-small.webp', import.meta.url).href,
    still: new URL('../assets/dopaminita/wait-still.webp', import.meta.url).href,
  },
  open: {
    large: new URL('../assets/dopaminita/open.webp', import.meta.url).href,
    small: new URL('../assets/dopaminita/open-small.webp', import.meta.url).href,
    still: new URL('../assets/dopaminita/open-still.webp', import.meta.url).href,
  },
  asleep: {
    large: new URL('../assets/dopaminita/asleep.webp', import.meta.url).href,
    small: new URL('../assets/dopaminita/asleep-small.webp', import.meta.url).href,
    still: new URL('../assets/dopaminita/asleep-still.webp', import.meta.url).href,
  },
  no: {
    large: new URL('../assets/dopaminita/no.webp', import.meta.url).href,
    small: new URL('../assets/dopaminita/no-small.webp', import.meta.url).href,
    still: new URL('../assets/dopaminita/no-still.webp', import.meta.url).href,
  },
  idle: {
    large: new URL('../assets/dopaminita/idle.webp', import.meta.url).href,
    small: new URL('../assets/dopaminita/idle-small.webp', import.meta.url).href,
    still: new URL('../assets/dopaminita/idle-still.webp', import.meta.url).href,
  },
};
