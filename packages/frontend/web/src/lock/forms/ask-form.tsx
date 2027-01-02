import {
  Alert,
  AlertDescription,
  Button,
  cn,
  Input,
  ToggleGroup,
  ToggleGroupItem,
} from '@dopaminita/design-system-web';
import { KeyRound } from '@dopaminita/design-system-web/icons';
import {
  LOCK_LIMITS,
  OPEN_MINUTES,
  type OpenMinutes,
  type RequestKind,
} from '@dopaminita/shared/constants/lock';
import { type ReactNode, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ServiceIcon } from '../../services';
import { useLockWords } from '../hooks/use-lock-words';
import type { ThingView } from '../lib/lock-views';

export interface AskValues {
  kind: RequestKind;
  blockIds: string[];
  minutes: OpenMinutes;
  reason: string;
}

/** Asks the guardians: to open something for a while, or to change the rules. */
export function AskForm({
  things,
  initialThingId,
  canAskForRules = false,
  isPending,
  problem,
  onAsk,
}: {
  /** What is locked right now. */
  things: readonly ThingView[];
  /** Already chosen, where it is clear what is wanted. */
  initialThingId?: string;
  canAskForRules?: boolean;
  isPending: boolean;
  /** Why the last try did not get through. Already translated. */
  problem: string | null;
  onAsk: (values: AskValues) => void;
}) {
  const { t } = useTranslation();
  const words = useLockWords();
  const reasonId = useId();
  const [wantsRules, setWantsRules] = useState(false);
  const [chosen, setChosen] = useState<readonly string[]>(() =>
    initialThingId ? [initialThingId] : things.length === 1 ? [things[0].id] : [],
  );
  const [minutes, setMinutes] = useState<OpenMinutes>(OPEN_MINUTES[0]);
  const [reason, setReason] = useState('');

  // Something can open or go while this is being written.
  const blockIds = wantsRules ? [] : chosen.filter((id) => things.some((it) => it.id === id));
  const isReady = wantsRules || blockIds.length > 0;

  const toggle = (id: string) => {
    setWantsRules(false);
    setChosen((ids) => (ids.includes(id) ? ids.filter((it) => it !== id) : [...ids, id]));
  };

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isReady) return;
        onAsk({ kind: wantsRules ? 'change' : 'open', blockIds, minutes, reason: reason.trim() });
      }}
    >
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 text-sm text-ink-600">{t('lock.ask.what')}</legend>
        <div className="flex flex-wrap gap-2">
          {things.map((thing) => (
            <Choice
              key={thing.id}
              isChosen={blockIds.includes(thing.id)}
              onClick={() => toggle(thing.id)}
              icon={<ServiceIcon service={thing.service} name={thing.name} className="size-7" />}
            >
              {thing.name}
            </Choice>
          ))}
          {canAskForRules ? (
            <Choice
              isChosen={wantsRules}
              onClick={() => setWantsRules(!wantsRules)}
              icon={
                <span className="flex size-7 items-center justify-center rounded-[27%] bg-accent-gold text-black">
                  <KeyRound className="size-4" aria-hidden="true" />
                </span>
              }
            >
              {t('lock.ask.rules')}
            </Choice>
          ) : null}
        </div>
      </fieldset>

      {wantsRules ? (
        <p className="text-sm leading-normal text-ink-600">
          {t('lock.ask.rulesNote', { time: words.span(LOCK_LIMITS.CHANGE_MINUTES) })}
        </p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-ink-600">{t('lock.ask.minutes')}</span>
          <ToggleGroup
            aria-label={t('lock.ask.minutes')}
            value={[String(minutes)]}
            onValueChange={([value]) => {
              const next = OPEN_MINUTES.find((it) => String(it) === value);
              if (next) setMinutes(next);
            }}
          >
            {OPEN_MINUTES.map((it) => (
              <ToggleGroupItem key={it} value={String(it)}>
                {t('lock.ask.minutesShort', { count: it })}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      )}

      <div className="flex flex-col gap-2.5">
        <label htmlFor={reasonId} className="text-sm text-ink-600">
          {t('lock.ask.why')}
        </label>
        <Input
          id={reasonId}
          value={reason}
          maxLength={280}
          enterKeyHint="send"
          placeholder={t('lock.ask.whyPlaceholder')}
          onChange={(event) => setReason(event.target.value)}
        />
      </div>

      {problem ? (
        <Alert variant="destructive">
          <AlertDescription>{problem}</AlertDescription>
        </Alert>
      ) : null}

      <Button type="submit" variant="blue" size="lg" disabled={!isReady || isPending}>
        {t('lock.ask.send')}
      </Button>
    </form>
  );
}

function Choice({
  isChosen,
  onClick,
  icon,
  children,
}: {
  isChosen: boolean;
  onClick: () => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={isChosen}
      onClick={onClick}
      className={cn(
        'flex h-11 max-w-full items-center gap-2 rounded-full bg-secondary py-2 pr-4 pl-2.5 text-base font-medium text-ink-900 transition-colors',
        isChosen ? 'bg-accent-blue/25 ring-2 ring-accent-blue ring-inset' : 'hover:bg-accent',
      )}
    >
      {icon}
      <span className="truncate">{children}</span>
    </button>
  );
}
