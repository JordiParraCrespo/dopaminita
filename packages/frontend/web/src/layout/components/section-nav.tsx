import { cn } from '@dopaminita/design-system-web';
import { ChevronLeft, ChevronRight, type LucideIcon } from '@dopaminita/design-system-web/icons';
import { Link, type LinkProps } from '@tanstack/react-router';
import type { ReactNode } from 'react';

export interface SectionNavItem<TKey extends string> {
  key: TKey;
  icon: LucideIcon;
  /** Already translated. */
  label: string;
}

/**
 * Settings: a panel with its sections at the left and the open one at the
 * right. On a phone there is room for one of the two, so it is the list until a
 * section is opened. Which one is open lives in the address: it can be linked
 * to, and the back button steps out of it.
 */
export function SectionNav<TKey extends string>({
  title,
  items,
  active,
  isChosen,
  linkTo,
  backTo,
  foot,
  children,
}: {
  title: string;
  items: readonly SectionNavItem<TKey>[];
  active: TKey;
  /** Whether the address names it, and it is not just the first one. */
  isChosen: boolean;
  linkTo: (key: TKey) => LinkProps;
  /** The list itself, for a phone. */
  backTo: LinkProps;
  /** What is under the list and opens no section. */
  foot?: ReactNode;
  /** The open section. */
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-0 flex-1 md:items-center md:justify-center md:p-8">
      <div
        data-surface="panel"
        className="flex h-full min-h-0 w-full overflow-hidden bg-background md:max-h-[40rem] md:max-w-[54rem] md:rounded-4xl md:bg-chrome-bg"
      >
        <nav
          aria-label={title}
          className={cn(
            'w-full flex-none flex-col gap-1 overflow-y-auto px-4 pt-7 pb-28 md:flex md:w-64 md:border-r md:border-border-subtle md:px-4 md:pb-7',
            isChosen ? 'hidden' : 'flex',
          )}
        >
          <h1 className="mb-4 px-3 text-xl font-semibold text-ink-900">{title}</h1>
          {items.map(({ key, icon: Icon, label }) => (
            <Link
              key={key}
              {...linkTo(key)}
              aria-current={key === active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-md px-3 py-3 text-base text-ink-900 transition-colors hover:bg-surface-hover md:py-2.5',
                key === active && 'md:bg-secondary',
              )}
            >
              <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
              <span className="flex-1">{label}</span>
              <ChevronRight className="size-4 text-ink-400 md:hidden" aria-hidden="true" />
            </Link>
          ))}
          {foot ? <div className="mt-auto pt-6">{foot}</div> : null}
        </nav>

        <div
          className={cn(
            'min-w-0 flex-1 overflow-y-auto px-5 pt-7 pb-28 md:block md:px-8 md:pb-8',
            isChosen ? 'block' : 'hidden',
          )}
        >
          <h1 className="sr-only md:hidden">{title}</h1>
          <Link
            {...backTo}
            className="mb-5 inline-flex items-center gap-1 text-base text-accent-blue md:hidden"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
            {title}
          </Link>
          {children}
        </div>
      </div>
    </main>
  );
}
