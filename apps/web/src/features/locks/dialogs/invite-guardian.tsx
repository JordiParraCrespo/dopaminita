import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@dopaminita/design-system-web';
import { useInviteGuardian, useLock } from '@dopaminita/frontend-consumer/react';
import { useErrorMessage, useLocale, useLockWords } from '@dopaminita/frontend-web';
import { GUARDIAN_CHARACTERS } from '@dopaminita/shared/constants/lock';
import { LOCALES } from '@dopaminita/shared/schemas/profile';
import { useTranslation } from 'react-i18next';
import { InviteShare } from '@/features/locks/components/invite-share';
import { GuardianForm } from '@/features/locks/forms/guardian-form';

/** Makes the link that gives a friend a key, and then the ways to send it. */
export function InviteGuardianDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const words = useLockWords();
  const resolveError = useErrorMessage();
  const { data: lock } = useLock();
  const invite = useInviteGuardian();
  const ownLocale = useLocale();
  const locale = LOCALES.find((it) => it === ownLocale) ?? LOCALES[0];

  // A plush nobody is yet: two friends with one face are hard to tell apart.
  const taken = new Set(lock?.guardians.map(({ character }) => character));
  const character = GUARDIAN_CHARACTERS.find((it) => !taken.has(it)) ?? GUARDIAN_CHARACTERS[0];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {invite.data ? (
          <>
            <DialogHeader>
              <DialogTitle>
                {t('lock.guardians.link.title', { name: invite.variables?.name })}
              </DialogTitle>
              <DialogDescription>
                {t('lock.guardians.link.body', { date: words.day(invite.data.expiresAt) })}
              </DialogDescription>
            </DialogHeader>
            <InviteShare
              url={invite.data.url}
              message={t('lock.guardians.link.message', { url: invite.data.url })}
              onDone={onClose}
            />
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{t('lock.guardians.form.title')}</DialogTitle>
              <DialogDescription>{t('lock.guardians.emptyBody')}</DialogDescription>
            </DialogHeader>
            <GuardianForm
              isNew
              values={{ name: '', character, locale }}
              isPending={invite.isPending}
              problem={invite.error && resolveError(invite.error).message}
              onSubmit={(values) => invite.mutate(values)}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
