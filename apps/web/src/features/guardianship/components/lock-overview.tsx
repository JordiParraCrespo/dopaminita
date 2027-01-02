import type { GuardianshipEntity } from '@dopaminita/frontend-consumer';
import {
  DeviceRow,
  formatRelativeTime,
  GroupHeading,
  PlushFace,
  RowMeta,
  SectionCard,
  SectionRow,
  ThingRow,
  useLocale,
  useLockWords,
} from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { tellHistory } from '@/features/guardianship/lib/history';

/** Everything a guardian may see of the lock: what is out of reach, where, who else holds a key, and what happened. */
export function LockOverview({ page, now }: { page: GuardianshipEntity; now: Date }) {
  const { t } = useTranslation();
  const words = useLockWords();
  const locale = useLocale();
  const { guardian, ownerName: owner, isOn, blocks, devices, activity } = page;
  const others = page.guardians.filter(({ id }) => id !== guardian.id);

  return (
    <>
      <section>
        <GroupHeading>
          {t(isOn ? 'guardianship.page.blocks' : 'guardianship.page.blocksSetup', { owner })}
        </GroupHeading>
        <SectionCard>
          {blocks.length === 0 ? <Empty>{t('guardianship.page.blocksEmpty')}</Empty> : null}
          {blocks.map((block) => (
            <ThingRow key={block.id} thing={block} isOn={isOn} now={now} />
          ))}
        </SectionCard>
      </section>

      {devices.length > 0 ? (
        <section>
          <GroupHeading>{t('guardianship.page.devices')}</GroupHeading>
          <SectionCard>
            {devices.map((device) => (
              <DeviceRow key={device.id} device={device} isOn={isOn} now={now} />
            ))}
          </SectionCard>
        </section>
      ) : null}

      <section>
        <GroupHeading>{t('guardianship.page.others')}</GroupHeading>
        <SectionCard>
          {others.length === 0 ? <Empty>{t('guardianship.page.onlyYou')}</Empty> : null}
          {others.map(({ id, name, character }) => (
            <SectionRow key={id} className="py-3">
              <PlushFace character={character} />
              <RowMeta name={name} />
            </SectionRow>
          ))}
        </SectionCard>
      </section>

      <section>
        <GroupHeading>{t('guardianship.page.history')}</GroupHeading>
        <SectionCard>
          {activity.length === 0 ? <Empty>{t('guardianship.page.historyEmpty')}</Empty> : null}
          {activity.map((it) => (
            <div key={it.id} className="flex items-baseline justify-between gap-4 px-5 py-3">
              <span className="min-w-0 text-sm leading-normal text-ink-900">
                {tellHistory(it, owner, t, words)}
              </span>
              <span className="shrink-0 text-xs text-ink-400">
                {formatRelativeTime(it.createdAt, locale, now) ?? t('guardianship.request.now')}
              </span>
            </div>
          ))}
        </SectionCard>
      </section>
    </>
  );
}

function Empty({ children }: { children: string }) {
  return <p className="px-5 py-6 text-center text-base text-ink-600">{children}</p>;
}
