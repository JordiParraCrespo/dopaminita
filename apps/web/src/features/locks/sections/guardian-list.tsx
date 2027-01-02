import { KeyRound, Link2, Pencil } from '@dopaminita/design-system-web/icons';
import { useLock } from '@dopaminita/frontend-consumer/react';
import { LoadFailed, SectionCard } from '@dopaminita/frontend-web';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GuardianRow } from '@/features/locks/components/guardian-row';
import { ListSkeleton } from '@/features/locks/components/list-skeleton';
import { RowMenu } from '@/features/locks/components/row-menu';
import { EditGuardianDialog } from '@/features/locks/dialogs/edit-guardian';
import { NewLinkDialog } from '@/features/locks/dialogs/new-link';
import { RemoveGuardianDialog } from '@/features/locks/dialogs/remove-guardian';
import { useLockNow } from '@/features/locks/hooks/use-lock-now';

const DIALOGS = {
  edit: EditGuardianDialog,
  link: NewLinkDialog,
  remove: RemoveGuardianDialog,
} as const;

/** Who holds a key and who was asked to. Who that is cannot change while they hold it. */
export function GuardianList() {
  const { t } = useTranslation();
  const { data: lock, error, isPending, isFetching, refetch } = useLock();
  const now = useLockNow(lock);
  const [chosen, setChosen] = useState<{ id: string; to: keyof typeof DIALOGS } | null>(null);

  if (isPending) return <ListSkeleton />;
  if (!lock) return <LoadFailed error={error} isRetrying={isFetching} onRetry={refetch} />;

  const isLocked = !lock.isLoose(now);
  const guardian = lock.guardians.find(({ id }) => id === chosen?.id);
  const ChosenDialog = chosen && DIALOGS[chosen.to];

  return (
    <>
      <SectionCard>
        {lock.guardians.length === 0 ? (
          <div className="flex flex-col gap-1.5 px-5 py-10 text-center text-base text-balance">
            <p className="text-ink-900">{t('lock.guardians.empty')}</p>
            <p className="text-ink-600">{t('lock.guardians.emptyBody')}</p>
          </div>
        ) : null}
        {lock.guardians.map((it) => (
          <GuardianRow key={it.id} guardian={it} now={now}>
            <RowMenu
              label={t('lock.options', { name: it.name })}
              actions={[
                {
                  label: t('lock.guardians.edit'),
                  icon: Pencil,
                  onChoose: () => setChosen({ id: it.id, to: 'edit' }),
                },
                {
                  label: t(it.hasJoined ? 'lock.guardians.newLink' : 'lock.guardians.sendAgain'),
                  icon: Link2,
                  isDisabled: isLocked,
                  onChoose: () => setChosen({ id: it.id, to: 'link' }),
                },
                {
                  label: t('lock.guardians.remove'),
                  icon: KeyRound,
                  isDestructive: true,
                  isDisabled: isLocked,
                  onChoose: () => setChosen({ id: it.id, to: 'remove' }),
                },
              ]}
            />
          </GuardianRow>
        ))}
      </SectionCard>

      {guardian && ChosenDialog ? (
        <ChosenDialog guardian={guardian} onClose={() => setChosen(null)} />
      ) : null}
    </>
  );
}
