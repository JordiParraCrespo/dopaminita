import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import { registerSchema } from '../auth.schema';
import { updateProfileSchema } from '../profile.schema';
import { updateUserSchema } from '../user.schema';

/**
 * A name made of spaces is no name. Measured before it was trimmed, "   "
 * passed `min(1)` and was stored: a person drawn as a blank row nobody can
 * tell apart.
 */
const account = { email: 'ada@example.com', password: 'long-enough' };
const person = { firstName: 'Ada', lastName: 'Lovelace' };

const NAMES: [schema: string, z.ZodType, field: string, rest: object][] = [
  ['updateProfileSchema', updateProfileSchema, 'firstName', {}],
  ['registerSchema', registerSchema, 'firstName', { ...account, ...person }],
  ['registerSchema', registerSchema, 'lastName', { ...account, ...person }],
  ['updateUserSchema', updateUserSchema, 'firstName', {}],
];

describe('names', () => {
  it.each(NAMES)('%s refuses a blank name (%#) and trims one', (_name, schema, field, rest) => {
    const blank = schema.safeParse({ ...rest, [field]: '   ' });
    expect(blank.error?.issues).toMatchObject([{ code: 'too_small', path: [field] }]);
    expect(schema.parse({ ...rest, [field]: '  Ada  ' })).toMatchObject({ [field]: 'Ada' });
  });

  // An account signed up under one word has no last name, and its owner can still save it.
  it.each([updateProfileSchema, updateUserSchema])(
    'let an edit leave the last name empty (%#)',
    (schema) => {
      expect(schema.parse({ lastName: '   ' })).toEqual({ lastName: '' });
    },
  );
});
