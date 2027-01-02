import { Bubble } from '@dopaminita/design-system-web';
import type { GuardianCharacter } from '@dopaminita/shared/constants/lock';
import type { ReactNode } from 'react';
import { PlushFace } from '../../mascot';

/** What a guardian said: their plush beside it, their name above. */
export function GuardianLine({
  name,
  character,
  children,
}: {
  name: string;
  character: GuardianCharacter;
  children: ReactNode;
}) {
  return (
    <div className="flex max-w-full items-end gap-2.5">
      <PlushFace character={character} className="size-9" />
      <div className="flex min-w-0 flex-col gap-1">
        <span className="px-1 text-xs text-ink-600">{name}</span>
        <Bubble className="max-w-[min(100%,34rem)]">{children}</Bubble>
      </div>
    </div>
  );
}
