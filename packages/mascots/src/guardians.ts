/** The plushes a guardian can be. The same list as `GUARDIAN_CHARACTERS` in `@dopaminita/shared`. */
export type Guardian = 'bruna' | 'nil' | 'mar' | 'roc' | 'lua' | 'teo' | 'blai' | 'zoe';

/** With the key around the neck, or holding it up. */
export type GuardianMood = 'idle' | 'give';

// Written out because a bundler only follows addresses it can read.
export const guardians: Record<Guardian, Record<GuardianMood, { large: string; still: string }>> = {
  bruna: {
    idle: {
      large: new URL('../assets/bruna/idle.webp', import.meta.url).href,
      still: new URL('../assets/bruna/idle-still.webp', import.meta.url).href,
    },
    give: {
      large: new URL('../assets/bruna/give.webp', import.meta.url).href,
      still: new URL('../assets/bruna/give-still.webp', import.meta.url).href,
    },
  },
  nil: {
    idle: {
      large: new URL('../assets/nil/idle.webp', import.meta.url).href,
      still: new URL('../assets/nil/idle-still.webp', import.meta.url).href,
    },
    give: {
      large: new URL('../assets/nil/give.webp', import.meta.url).href,
      still: new URL('../assets/nil/give-still.webp', import.meta.url).href,
    },
  },
  mar: {
    idle: {
      large: new URL('../assets/mar/idle.webp', import.meta.url).href,
      still: new URL('../assets/mar/idle-still.webp', import.meta.url).href,
    },
    give: {
      large: new URL('../assets/mar/give.webp', import.meta.url).href,
      still: new URL('../assets/mar/give-still.webp', import.meta.url).href,
    },
  },
  roc: {
    idle: {
      large: new URL('../assets/roc/idle.webp', import.meta.url).href,
      still: new URL('../assets/roc/idle-still.webp', import.meta.url).href,
    },
    give: {
      large: new URL('../assets/roc/give.webp', import.meta.url).href,
      still: new URL('../assets/roc/give-still.webp', import.meta.url).href,
    },
  },
  lua: {
    idle: {
      large: new URL('../assets/lua/idle.webp', import.meta.url).href,
      still: new URL('../assets/lua/idle-still.webp', import.meta.url).href,
    },
    give: {
      large: new URL('../assets/lua/give.webp', import.meta.url).href,
      still: new URL('../assets/lua/give-still.webp', import.meta.url).href,
    },
  },
  teo: {
    idle: {
      large: new URL('../assets/teo/idle.webp', import.meta.url).href,
      still: new URL('../assets/teo/idle-still.webp', import.meta.url).href,
    },
    give: {
      large: new URL('../assets/teo/give.webp', import.meta.url).href,
      still: new URL('../assets/teo/give-still.webp', import.meta.url).href,
    },
  },
  blai: {
    idle: {
      large: new URL('../assets/blai/idle.webp', import.meta.url).href,
      still: new URL('../assets/blai/idle-still.webp', import.meta.url).href,
    },
    give: {
      large: new URL('../assets/blai/give.webp', import.meta.url).href,
      still: new URL('../assets/blai/give-still.webp', import.meta.url).href,
    },
  },
  zoe: {
    idle: {
      large: new URL('../assets/zoe/idle.webp', import.meta.url).href,
      still: new URL('../assets/zoe/idle-still.webp', import.meta.url).href,
    },
    give: {
      large: new URL('../assets/zoe/give.webp', import.meta.url).href,
      still: new URL('../assets/zoe/give-still.webp', import.meta.url).href,
    },
  },
};
