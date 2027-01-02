import { render, toPlainText } from '@react-email/render';
import * as React from 'react';
import type { EmailContent } from './email.service';
import { Letter } from './templates/letter';

/** A heading in capitals, as it would be, shouts a name. */
const asWritten = { selector: 'h1', options: { uppercase: false } };

/**
 * Both halves of an email. Some people read only the text, and a filter trusts
 * an email without it less.
 */
export async function renderEmail(email: EmailContent): Promise<{ html: string; text: string }> {
  const html = await render(React.createElement(Letter, email));
  return { html, text: toPlainText(html, { selectors: [asWritten] }) };
}
