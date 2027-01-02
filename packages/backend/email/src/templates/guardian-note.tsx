import type { GuardianNoteEmailParams } from '../email.service';
import { ActionEmail } from './action-email';

export function GuardianNoteEmail(params: GuardianNoteEmailParams) {
  return <ActionEmail {...params} />;
}
