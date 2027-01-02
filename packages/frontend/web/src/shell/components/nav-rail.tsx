import {
  cn,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@dopaminita/design-system-web';
import { Link } from '@tanstack/react-router';
import type { NavItem } from '../lib/nav';

/** The screens as a column of icons, where there is room for one. */
export function NavRail({ label, items }: { label: string; items: readonly NavItem[] }) {
  return (
    <TooltipProvider>
      <nav
        aria-label={label}
        className="hidden w-18 shrink-0 flex-col items-center justify-center gap-3 border-r border-border-subtle py-6 md:flex"
      >
        {items.map(({ to, icon: Icon, label: name, hasNews }) => (
          <Tooltip key={to}>
            <TooltipTrigger
              render={
                <Link
                  to={to}
                  aria-label={name}
                  className={cn(
                    'relative flex size-11 items-center justify-center rounded-full text-ink-900 transition-colors hover:bg-surface-hover',
                    'aria-[current=page]:bg-secondary',
                  )}
                />
              }
            >
              <Icon className="size-5.5" strokeWidth={1.75} />
              {hasNews ? <NewsDot /> : null}
            </TooltipTrigger>
            <TooltipContent side="right">{name}</TooltipContent>
          </Tooltip>
        ))}
      </nav>
    </TooltipProvider>
  );
}

export function NewsDot() {
  return (
    <span
      aria-hidden="true"
      className="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-accent-pink ring-2 ring-background"
    />
  );
}
