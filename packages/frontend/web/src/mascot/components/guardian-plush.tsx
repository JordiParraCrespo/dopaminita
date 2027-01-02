import { cn } from '@dopaminita/design-system-web';
import { type Guardian, type GuardianMood, guardians } from '@dopaminita/mascots/guardians';
import { Plush } from './plush';

/** A guardian's plush, with the key around its neck or holding it up. */
export function GuardianPlush({
  character,
  mood = 'idle',
  className,
}: {
  character: Guardian;
  mood?: GuardianMood;
  className?: string;
}) {
  const { large, still } = guardians[character][mood];
  return <Plush clip={large} still={still} className={cn('size-44', className)} />;
}
