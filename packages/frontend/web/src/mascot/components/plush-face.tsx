import { cn } from '@dopaminita/design-system-web';
import { faces } from '@dopaminita/mascots/faces';
import type { Guardian } from '@dopaminita/mascots/guardians';
import { useLostPicture } from '../hooks/use-lost-picture';

/** A plush looking out of its dark circle: who is speaking, or who holds a key. */
export function PlushFace({
  character,
  className,
}: {
  character: Guardian | 'dopaminita';
  className?: string;
}) {
  const face = faces[character];
  const lost = useLostPicture(face);

  return (
    <span
      className={cn(
        'inline-flex size-10 shrink-0 overflow-hidden rounded-full bg-surface-stage',
        className,
      )}
    >
      <img {...lost} src={face} alt="" draggable={false} className="size-full select-none" />
    </span>
  );
}
