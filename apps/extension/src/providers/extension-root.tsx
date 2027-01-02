import { Toaster } from '@dopaminita/design-system-web';
import { DopaminitaProvider, defaultQueryClientOptions } from '@dopaminita/frontend-core/react';
import { ThemeProvider, useTheme } from '@dopaminita/frontend-web';
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { app } from '@/lib/dopaminita';
import { queryPersistOptions } from '@/lib/query';

/** Sonner reads `next-themes`, which this app does not run: hand it the kit's theme. */
function ThemedToaster() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <Toaster theme={theme} position="bottom-center" containerAriaLabel={t('common.notices')} />
  );
}

/**
 * What every extension page is wrapped in: the theme, the query cache, the
 * kernel and the one `Toaster`. Each page is its own document with its own
 * React root, so each gets its own copy — `mount.tsx` puts it there.
 */
export function ExtensionRoot({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: defaultQueryClientOptions(60_000) }),
  );

  return (
    <ThemeProvider>
      <PersistQueryClientProvider client={queryClient} persistOptions={queryPersistOptions}>
        <DopaminitaProvider app={app}>
          {children}
          <ThemedToaster />
        </DopaminitaProvider>
      </PersistQueryClientProvider>
    </ThemeProvider>
  );
}
