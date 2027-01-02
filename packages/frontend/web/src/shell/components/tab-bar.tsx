import { Link } from '@tanstack/react-router';
import type { NavItem } from '../lib/nav';
import { NewsDot } from './nav-rail';

/** The same screens under a thumb: a bar of glass that floats over the page on a phone. */
export function TabBar({ label, items }: { label: string; items: readonly NavItem[] }) {
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-sm items-center justify-between rounded-full border border-border-subtle bg-secondary/70 p-1.5 shadow-menu backdrop-blur-2xl backdrop-saturate-150 md:hidden"
    >
      {items.map(({ to, icon: Icon, label: name, hasNews }) => (
        <Link
          key={to}
          to={to}
          className="relative flex h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-ink-600 transition-colors aria-[current=page]:bg-surface-knob aria-[current=page]:text-ink-900"
        >
          <Icon className="size-5" strokeWidth={1.9} aria-hidden="true" />
          <span className="max-w-full truncate px-1 text-[10.5px] leading-tight font-medium">
            {name}
          </span>
          {hasNews ? <NewsDot /> : null}
        </Link>
      ))}
    </nav>
  );
}
