import { Alert, AlertDescription, Button, Card } from '@dopaminita/design-system-web';
import { Bell } from '@dopaminita/design-system-web/icons';
import type { GuardianshipEntity } from '@dopaminita/frontend-consumer';
import { useUpdateGuardianship } from '@dopaminita/frontend-consumer/react';
import { useErrorMessage } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { InstallSteps } from '@/features/guardianship/components/install-steps';
import { EmailForm } from '@/features/guardianship/forms/email-form';
import { useAlerts } from '@/features/guardianship/hooks/use-alerts';

/** How this guardian hears that they were asked. Until one way works, it is the next thing to do. */
export function AlertsCard({
  page: { guardian, ownerName: owner, pushKey },
}: {
  page: GuardianshipEntity;
}) {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const alerts = useAlerts(guardian.id, pushKey);
  const update = useUpdateGuardianship(guardian.id);
  const isOn = guardian.hasPush && alerts.readiness === 'ready';
  const onlyEmail = alerts.readiness === 'unsupported';
  const said = onlyEmail ? 'unsupported' : 'body';

  return (
    <Card size="lg">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-lg font-semibold text-ink-900">
          {t('guardianship.alerts.title', { owner })}
        </h2>
        <p className="text-base leading-normal text-ink-600">
          {t(`guardianship.alerts.${isOn ? 'on' : said}`, { owner })}
        </p>
      </div>

      {alerts.readiness === 'ready' && !isOn ? (
        <Button
          type="button"
          variant="blue"
          size="lg"
          disabled={alerts.isPending}
          onClick={alerts.turnOn}
        >
          <Bell />
          {t('guardianship.alerts.turnOn')}
        </Button>
      ) : null}
      {isOn ? (
        <Button
          type="button"
          variant="secondary"
          disabled={alerts.isPending}
          onClick={alerts.turnOff}
          className="self-start"
        >
          {t('guardianship.alerts.off')}
        </Button>
      ) : null}
      {alerts.readiness === 'blocked' || alerts.readiness === 'blockedOnIos' ? (
        <p className="text-base leading-normal text-ink-900">
          {t(`guardianship.alerts.${alerts.readiness}`)}
        </p>
      ) : null}
      {alerts.readiness === 'install' ? (
        <div className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <h3 className="text-base font-medium text-ink-900">
              {t('guardianship.alerts.installTitle')}
            </h3>
            <p className="text-sm leading-normal text-ink-600">
              {t('guardianship.alerts.installBody')}
            </p>
          </div>
          <InstallSteps />
        </div>
      ) : null}
      {alerts.hasFailed ? (
        <Alert variant="destructive">
          <AlertDescription>{t('guardianship.alerts.failed')}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-3.5 border-t border-border-subtle pt-5">
        {guardian.email ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 truncate text-base text-ink-900">
              {t('guardianship.alerts.emailOn', { email: guardian.email })}
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={update.isPending}
              onClick={() => update.mutate({ email: null })}
            >
              {t('guardianship.alerts.emailRemove')}
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-1">
              <h3 className="text-base font-medium text-ink-900">
                {t(`guardianship.alerts.${onlyEmail ? 'emailInstead' : 'emailTitle'}`)}
              </h3>
              <p className="text-sm leading-normal text-ink-600">
                {t('guardianship.alerts.emailBody', { owner })}
              </p>
            </div>
            <EmailForm
              isPending={update.isPending}
              onSubmit={(email) => update.mutate({ email })}
            />
          </>
        )}
        {update.error ? (
          <Alert variant="destructive">
            <AlertDescription>
              {resolveError(update.error, t('common.error')).message}
            </AlertDescription>
          </Alert>
        ) : null}
      </div>
    </Card>
  );
}
