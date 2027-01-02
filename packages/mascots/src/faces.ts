import type { Guardian } from './guardians';

// Written out because a bundler only follows addresses it can read.
export const faces: Record<Guardian | 'dopaminita', string> = {
  dopaminita: new URL('../assets/dopaminita/face.webp', import.meta.url).href,
  bruna: new URL('../assets/bruna/face.webp', import.meta.url).href,
  nil: new URL('../assets/nil/face.webp', import.meta.url).href,
  mar: new URL('../assets/mar/face.webp', import.meta.url).href,
  roc: new URL('../assets/roc/face.webp', import.meta.url).href,
  lua: new URL('../assets/lua/face.webp', import.meta.url).href,
  teo: new URL('../assets/teo/face.webp', import.meta.url).href,
  blai: new URL('../assets/blai/face.webp', import.meta.url).href,
  zoe: new URL('../assets/zoe/face.webp', import.meta.url).href,
};
