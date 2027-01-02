import { cn } from '@dopaminita/design-system-web';
import { useState } from 'react';
import { useLostPicture } from '../hooks/use-lost-picture';

const MOVES = '(prefers-reduced-motion: no-preference)';

/**
 * One plush, moving. Its first frame is there at once, and the clip, which
 * weighs twenty-five times as much, takes its place once all of it has come: a
 * guardian on a slow phone does not wait for it. A reader who asked their
 * device for less motion keeps the still. It says nothing a screen reader
 * needs: whatever it is doing is written beside it.
 */
export function Plush({
  clip,
  still,
  className,
}: {
  clip: string;
  still: string;
  className?: string;
}) {
  /** The last of the two that came. What another mood left here is neither. */
  const [loaded, setLoaded] = useState('');
  const lost = useLostPicture(still);

  return (
    <>
      <picture>
        {loaded === clip ? <source media={MOVES} srcSet={clip} /> : null}
        <img
          {...lost}
          src={still}
          alt=""
          draggable={false}
          onLoad={() => setLoaded((last) => (last === clip ? last : still))}
          className={cn('select-none', className)}
        />
      </picture>
      {loaded === still ? (
        <picture hidden>
          <source media={MOVES} srcSet={clip} />
          <img src={still} alt="" fetchPriority="low" onLoad={() => setLoaded(clip)} />
        </picture>
      ) : null}
    </>
  );
}
