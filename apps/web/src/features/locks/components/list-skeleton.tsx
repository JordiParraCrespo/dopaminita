import { Skeleton } from '@dopaminita/design-system-web';
import { SectionCard, SectionRow } from '@dopaminita/frontend-web';

/** A list on its way. */
export function ListSkeleton() {
  return (
    <SectionCard>
      {['first', 'second', 'third'].map((row) => (
        <SectionRow key={row}>
          <Skeleton className="size-11" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-48" />
          </div>
        </SectionRow>
      ))}
    </SectionCard>
  );
}
