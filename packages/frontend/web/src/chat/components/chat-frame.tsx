import type { ReactNode } from 'react';

/**
 * A chat that fills the screen: who it is with floats over it, and its lines
 * fade out under them. The list is laid out upside down, so the browser opens
 * it at its last line and holds it there while it grows, with no script
 * measuring anything.
 */
export function ChatFrame({
  badge,
  composer,
  children,
}: {
  badge: ReactNode;
  /** What can be said now, under the last line. */
  composer: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="relative flex min-h-0 flex-1 flex-col">
      <div className="pointer-events-none absolute inset-x-0 top-4 z-10 flex justify-center md:top-6">
        {badge}
      </div>
      <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain mask-t-from-[calc(100%-11rem)] mask-t-to-[calc(100%-5rem)]">
        <div className="mx-auto mb-auto flex w-full max-w-3xl flex-col gap-1.5 px-5 pt-44 pb-2">
          {children}
        </div>
      </div>
      {/* A form can be as tall as a small phone: it goes in front of the badge, and scrolls. */}
      <div className="relative z-20 mx-auto min-h-0 w-full max-w-3xl overflow-y-auto overscroll-contain px-5 pt-4 pb-28 md:pb-6">
        {composer}
      </div>
    </main>
  );
}
