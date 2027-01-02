import { Badge } from '@dopaminita/design-system-web';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { RowControl, RowMeta, SectionRow } from '../../layout';
import { ServiceIcon } from '../../services';
import type { BlockView } from '../lib/lock-views';
import { countdown } from '../lib/lock-words';

/** Something blocked: what it covers, and whether it is shut right now. */
export function ThingRow({
  thing,
  isOn,
  hasIphone = false,
  now,
  children,
}: {
  thing: BlockView;
  /** Whether the guardians hold the keys. */
  isOn: boolean;
  /** Only then is there a phone to have chosen its app on. */
  hasIphone?: boolean;
  now: Date;
  /** What can be done about it. */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const openFor = isOn && thing.openUntil ? Number(thing.openUntil) - Number(now) : 0;
  const sites = thing.domains.join(', ');
  const phone = hasIphone ? t(thing.onPhone ? 'lock.apps.onPhone' : 'lock.apps.notOnPhone') : null;

  return (
    <SectionRow>
      <ServiceIcon service={thing.service} name={thing.name} className="size-11" />
      <RowMeta
        name={<span className="block truncate">{thing.name}</span>}
        description={
          sites || phone ? (
            <>
              {sites ? <span className="line-clamp-2 break-words">{sites}</span> : null}
              {phone ? <span className="block">{phone}</span> : null}
            </>
          ) : undefined
        }
      />
      <RowControl>
        {openFor > 0 ? (
          <Badge variant="active" className="tabular-nums">
            {t('lock.apps.open', { time: countdown(openFor) })}
          </Badge>
        ) : (
          <Badge variant="neutral">{t(isOn ? 'lock.apps.locked' : 'lock.apps.ready')}</Badge>
        )}
        {children}
      </RowControl>
    </SectionRow>
  );
}
