import { Bell, type LucideIcon, Share, SquarePlus } from '@dopaminita/design-system-web/icons';
import { RowMedia } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

const STEPS = [
  { icon: Share, text: 'guardianship.alerts.installShare' },
  { icon: SquarePlus, text: 'guardianship.alerts.installAdd' },
  { icon: Bell, text: 'guardianship.alerts.installOpen' },
] as const satisfies readonly { icon: LucideIcon; text: string }[];

/** How to put this page on the Home Screen, which is where an iPhone lets it send notifications. */
export function InstallSteps() {
  const { t } = useTranslation();

  return (
    <ol className="flex flex-col gap-3">
      {STEPS.map(({ icon: Icon, text }) => (
        <li key={text} className="flex items-center gap-3 text-base text-ink-900">
          <RowMedia>
            <Icon aria-hidden="true" />
          </RowMedia>
          {t(text)}
        </li>
      ))}
    </ol>
  );
}
