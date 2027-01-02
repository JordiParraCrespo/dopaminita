import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Plush } from '../components/plush';
import { PlushFace } from '../components/plush-face';

afterEach(cleanup);

const CALM = { clip: '/calm.webp', still: '/calm-still.webp' };
const GLAD = { clip: '/glad.webp', still: '/glad-still.webp' };

function show(mood: typeof CALM) {
  const { container, rerender } = render(<Plush {...mood} />);
  const [seen, coming] = ['picture:not([hidden])', 'picture[hidden]'].map(
    (which) => (what: string) => container.querySelector(`${which} ${what}`),
  );
  return {
    seen,
    coming,
    arrives: (image: Element | null) => fireEvent.load(image as Element),
    isLost: (image: Element | null) => fireEvent.error(image as Element),
    becomes: (next: typeof CALM) => rerender(<Plush {...next} />),
  };
}

it('asks for the first frame, and for the clip only once that came', () => {
  const { seen, coming, arrives } = show(CALM);
  expect(seen('img')?.getAttribute('src')).toBe(CALM.still);
  expect(coming('source')).toBeNull();

  arrives(seen('img'));
  expect(coming('source')?.getAttribute('srcset')).toBe(CALM.clip);
  expect(seen('source')).toBeNull();

  arrives(coming('img'));
  expect(seen('source')?.getAttribute('srcset')).toBe(CALM.clip);
  expect(coming('img')).toBeNull();
});

it('moves only for who did not ask for less of it', () => {
  const { seen, coming, arrives } = show(CALM);
  arrives(seen('img'));
  expect(coming('source')?.getAttribute('media')).toBe('(prefers-reduced-motion: no-preference)');
  arrives(coming('img'));
  expect(seen('source')?.getAttribute('media')).toBe('(prefers-reduced-motion: no-preference)');
});

it('goes on moving when the clip it shows is loaded again', () => {
  const { seen, coming, arrives } = show(CALM);
  arrives(seen('img'));
  arrives(coming('img'));
  arrives(seen('img'));
  expect(seen('source')?.getAttribute('srcset')).toBe(CALM.clip);
});

it('starts another mood from its own first frame, however far the last one got', () => {
  const { seen, coming, arrives, becomes } = show(CALM);
  arrives(seen('img'));
  becomes(GLAD);
  expect(seen('img')?.getAttribute('src')).toBe(GLAD.still);
  expect(coming('img')).toBeNull();

  arrives(seen('img'));
  arrives(coming('img'));
  expect(seen('source')?.getAttribute('srcset')).toBe(GLAD.clip);
  becomes(CALM);
  expect(seen('source')).toBeNull();
  expect(seen('img')?.getAttribute('src')).toBe(CALM.still);
});

it('leaves nothing behind when its picture does not come, and the next mood tries again', () => {
  const { seen, coming, isLost, becomes } = show(CALM);
  expect(seen('img')?.hasAttribute('hidden')).toBe(false);
  isLost(seen('img'));
  expect(seen('img')?.hasAttribute('hidden')).toBe(true);
  expect(coming('img')).toBeNull();

  becomes(GLAD);
  expect(seen('img')?.hasAttribute('hidden')).toBe(false);
});

it('leaves an empty circle where a face does not come', () => {
  const { container, rerender } = render(<PlushFace character="dopaminita" />);
  const face = () => container.querySelector('img') as Element;
  fireEvent.error(face());
  expect(face().hasAttribute('hidden')).toBe(true);

  rerender(<PlushFace character="bruna" />);
  expect(face().hasAttribute('hidden')).toBe(false);
});
