import { cn } from '@dopaminita/design-system-web';
import { dopaminita, type Mood } from '@dopaminita/mascots/dopaminita';
import { Plush } from './plush';

/** Dopaminita, doing what the lock is doing. */
export function Mascot({ mood, className }: { mood: Mood; className?: string }) {
  const { large, still } = dopaminita[mood];
  return <Plush clip={large} still={still} className={cn('size-56', className)} />;
}
