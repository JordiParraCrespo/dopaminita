import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { LanguageSwitcher } from '../../i18n';
import type { NavTo } from '../../shell';
import { BrandLogo } from './brand-logo';

/**
 * The page around the sign-in screens: one column in the middle and nothing to
 * look at but it. It is chrome, not a gate: who may be here is each child
 * route's own `beforeLoad`.
 */
export function AuthLayout({
  links = [],
  children,
}: {
  /** Footer links: privacy, terms. */
  links?: readonly { to: NavTo; label: string }[];
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background px-6">
      <header className="flex items-center justify-between py-5">
        <BrandLogo />
        <LanguageSwitcher />
      </header>

      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center pb-10">
        {children}
      </main>

      {links.length > 0 ? (
        <footer className="flex justify-center gap-5 py-6 text-sm text-ink-400">
          {links.map((link) => (
            <Link key={link.to} to={link.to} className="transition-colors hover:text-ink-900">
              {link.label}
            </Link>
          ))}
        </footer>
      ) : null}
    </div>
  );
}
