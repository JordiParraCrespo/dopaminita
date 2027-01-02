import { cn } from '@dopaminita/design-system-web';
import type { ReactNode } from 'react';

/** One screen of the signed-in app: a title, a line under it, and a column. */
export function Page({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div
        className={cn(
          'mx-auto flex w-full max-w-2xl flex-col gap-8 px-5 pt-10 pb-32 md:pt-16 md:pb-16',
          className,
        )}
      >
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 basis-72">
            <h1 className="text-3xl font-semibold text-balance text-ink-900">{title}</h1>
            {description ? (
              <p className="mt-2.5 text-base leading-normal text-pretty text-ink-600">
                {description}
              </p>
            ) : null}
          </div>
          {action}
        </header>
        {children}
      </div>
    </main>
  );
}
