import { cn, toast } from '@dopaminita/design-system-web';
import { Check } from '@dopaminita/design-system-web/icons';
import type { BlockEntity } from '@dopaminita/frontend-consumer';
import { useAddBlock, useRemoveBlock } from '@dopaminita/frontend-consumer/react';
import { ServiceIcon, useErrorMessage } from '@dopaminita/frontend-web';
import { SERVICES, type ServiceKey } from '@dopaminita/shared/constants/lock';
import { useTranslation } from 'react-i18next';

/** One of the usual apps: a tap blocks it, and another takes it off while that is free. */
export function AppTile({
  service,
  block,
  canRemove,
}: {
  service: ServiceKey;
  /** The one that is on the list already. */
  block: BlockEntity | undefined;
  canRemove: boolean;
}) {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const add = useAddBlock();
  const remove = useRemoveBlock();
  const isBusy = add.isPending || remove.isPending;
  // Drawn as it will be, and back as it was if the server says no.
  const isChosen = add.isPending || (Boolean(block) && !remove.isPending);
  const { name } = SERVICES[service];
  const onError = (error: Error) => toast.error(resolveError(error, t('common.error')).message);

  return (
    <button
      type="button"
      aria-pressed={isChosen}
      disabled={isBusy || (Boolean(block) && !canRemove)}
      onClick={() =>
        block ? remove.mutate(block.id, { onError }) : add.mutate({ name, service }, { onError })
      }
      className={cn(
        'flex h-14 items-center gap-3 rounded-2xl bg-secondary px-3 text-left text-base font-medium text-ink-900 transition-colors',
        isChosen
          ? 'bg-accent-blue/20 ring-2 ring-accent-blue ring-inset'
          : 'hover:bg-accent disabled:opacity-60',
      )}
    >
      <ServiceIcon service={service} name={name} className="size-8" />
      <span className="min-w-0 flex-1 truncate">{name}</span>
      {isChosen ? <Check className="size-4 shrink-0 text-accent-blue" aria-hidden="true" /> : null}
    </button>
  );
}
