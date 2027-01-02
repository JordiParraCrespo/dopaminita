import type { GuardianEntity } from '@dopaminita/frontend-consumer';
import { PlushFace, RowControl, RowMeta, SectionRow, useLockWords } from '@dopaminita/frontend-web';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

const REACH = {
  push: 'lock.guardians.reachPush',
  email: 'lock.guardians.reachEmail',
  none: 'lock.guardians.reachNone',
} as const;

/** One guardian: whether they hold a key yet, and how a request gets to them. */
export function GuardianRow({
  guardian,
  now,
  children,
}: {
  guardian: GuardianEntity;
  now: Date;
  /** Their menu. */
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const words = useLockWords();
  const { joinedAt, reach, browsers } = guardian;

  return (
    <SectionRow>
      <PlushFace character={guardian.character} className="size-12" />
      <RowMeta
        name={<span className="block truncate">{guardian.name}</span>}
        description={
          joinedAt ? (
            <>
              <p>{t('lock.guardians.holds', { date: words.day(joinedAt) })}</p>
              <p>{t(REACH[reach ?? 'none'])}</p>
              {browsers.length > 0 ? (
                <p>
                  {t('lock.guardians.browsers', {
                    browsers: words.all([...new Set(browsers.map(({ label }) => label))]),
                  })}
                </p>
              ) : null}
            </>
          ) : (
            t(
              guardian.hasOpenInvite(now)
                ? 'lock.guardians.invited'
                : 'lock.guardians.inviteExpired',
            )
          )
        }
      />
      <RowControl>{children}</RowControl>
    </SectionRow>
  );
}
