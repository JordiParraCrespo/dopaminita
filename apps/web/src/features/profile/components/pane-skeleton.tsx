import { Skeleton } from '@dopaminita/design-system-web';
import { SectionCard, SectionRow } from '@dopaminita/frontend-web';

/** A settings pane on its way. */
export function PaneSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-64" />
      </div>
      <SectionCard>
        {['first', 'second'].map((row) => (
          <SectionRow key={row}>
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-10 flex-1" />
          </SectionRow>
        ))}
      </SectionCard>
    </div>
  );
}
