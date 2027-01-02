import { z } from 'zod';

// `email` and `role` are left out on purpose. `role` maps to the Better Auth
// `user.role` column, which gates the admin plugin (impersonate/ban/set-password)
// and is unioned into the caller's CASL ability: letting a profile update write
// it turns `update User` into privilege escalation. Role changes go through the
// dedicated, grant-checked paths instead, `PUT /v1/users/:userId/roles` for
// the dynamic-RBAC join and the admin plugin's `set-role` for `user.role`.
export const updateUserSchema = z.object({
  firstName: z.string().trim().min(1).optional(),
  // May be empty: someone who signed up under one word has no last name.
  lastName: z.string().trim().optional(),
});

export type UpdateUserDto = z.infer<typeof updateUserSchema>;
