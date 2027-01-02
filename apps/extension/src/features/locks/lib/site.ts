import type { BlockEntity, LockEntity } from '@dopaminita/frontend-consumer';
import { covers } from '@/runtime/sites';

/** One site, as the lock sees it. */
export interface SiteState {
  /** What covers it. None: it is not a site of this lock. */
  readonly blocks: readonly BlockEntity[];
  /** What keeps it asleep right now. Two blocks may cover one site, and it takes both to wake it. */
  readonly shut: readonly BlockEntity[];
  /** When it goes back to sleep; null while it is asleep, and when nothing would put it to sleep. */
  readonly awakeUntil: Date | null;
}

export function siteState(lock: LockEntity, host: string, now: Date): SiteState {
  const blocks = lock.blocks.filter(({ domains }) => covers(domains, host));
  const shut = lock.isOn ? blocks.filter((block) => !block.isOpen(now)) : [];
  const ends = blocks.flatMap(({ openUntil }) => (openUntil ? [Number(openUntil)] : []));
  const isAwakeForAWhile = lock.isOn && shut.length === 0 && ends.length > 0;
  return { blocks, shut, awakeUntil: isAwakeForAWhile ? new Date(Math.min(...ends)) : null };
}

/** What to call it: what its owner calls it, or its address without the `www`. */
export function siteName({ blocks }: Pick<SiteState, 'blocks'>, host: string): string {
  return blocks.length === 1 ? blocks[0].name : host.replace(/^www\./, '');
}
