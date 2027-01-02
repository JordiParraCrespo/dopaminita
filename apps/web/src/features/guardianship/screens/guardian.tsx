import { NoticePage } from '@dopaminita/frontend-web';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GuardianPage } from '@/features/guardianship/sections/guardian-page';

/** What a guardian opens from a notification, from their Home Screen or from a chat. */
export function GuardianScreen({
  guardianId,
  handOff,
}: {
  guardianId: string;
  /** The code an installed page is opened with. */
  handOff: string | undefined;
}) {
  const { t } = useTranslation();
  const [hasResigned, setResigned] = useState(false);

  // Nothing is left to ask for: the key they gave back was what opened the page.
  return hasResigned ? (
    <NoticePage
      mood="open"
      title={t('guardianship.gone.title')}
      description={t('guardianship.gone.body')}
    />
  ) : (
    <GuardianPage guardianId={guardianId} handOff={handOff} onResigned={() => setResigned(true)} />
  );
}
