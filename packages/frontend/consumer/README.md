# @dopaminita/frontend-consumer

The consumer product's domain, on top of the kernel. It holds what
`apps/web` and `apps/mobile` need and the control plane does not:
organizations (workspaces, members, invitations) and the signed-in person's
profile and sessions. Each module is an entity, an error
catalog, a repository over `@dopaminita/api-client`, a service and an InversifyJS
`ContainerModule`; `src/react/` turns those services into TanStack Query
hooks. Like the kernel it is platform-free — the same code runs in the Vite
app and the Expo app — and it never imports `@dopaminita/frontend-admin`.

An app becomes the consumer product by loading `consumerModules` into
`DopaminitaApp.create({ modules })`.

## What it exports

`@dopaminita/frontend-consumer` (`src/index.ts`):

- **di** — `ConsumerApp`, `consumerModules`, `TOKENS` (the kernel's `TOKENS`
  spread, plus `OrganizationsRepository`, `OrganizationsService`,
  `ProfileRepository`, `ProfileService`).
- **modules/organizations** — `OrganizationEntity`,
  `OrganizationMemberEntity`, `OrganizationInvitationEntity`,
  `OrganizationsService`, `OrganizationsRepository`, `OrganizationsModule`,
  `OrganizationsErrors`, `MemberFilters`.
- **modules/profile** — `ProfileEntity`, `UserSessionEntity`,
  `ProfileService`, `ProfileRepository`, `ProfileModule`, `ProfileErrors`.

`@dopaminita/frontend-consumer/react` (`src/react/index.ts`):

- `useConsumerApp` — the product's services off the kernel container.
- Profile: `useMyProfile`, `useUpdateMyProfile`, `useChangeOwnPassword`,
  `useUploadAvatar`, `useDeleteAvatar`, `useProfileSessions`,
  `useRevokeProfileSession`, `useRevokeOtherProfileSessions`, `profileKeys`.
- Sign-up: `useRegister` (only this product has a registration flow).
- `CONSUMER_NON_PERSISTED_FEATURES` — the feature prefixes an app keeps out
  of the persisted query cache.

`@dopaminita/frontend-consumer/organizations` (`src/organizations/`) holds the
organization hooks: `useOrganizations`, `useCreateOrganization`,
`useUpdateOrganization`, `useOrganizationMembers`,
`useRemoveOrganizationMember`, `useUpdateOrganizationMemberRole`,
`useInviteMembers`, `useOrganizationInvitations`,
`useCancelOrganizationInvitation`, `useMyInvitations`,
`useAcceptInvitation` and `organizationsKeys`.

## How to use it

`apps/web/src/features/organizations/sections/workspace-gate.tsx` reads the
workspace list the shell names:

```tsx
import { useOrganizations } from '@dopaminita/frontend-consumer/organizations';

const organizations = useOrganizations();
const organization = organizations.data?.[0];
```

`apps/mobile/lib/query.ts` names the features that never reach the on-device
cache:

```ts
import { CONSUMER_NON_PERSISTED_FEATURES } from '@dopaminita/frontend-consumer/react';

export const { queryClient, persistOptions } = createQueryPersistence({
  nonPersistedFeatures: CONSUMER_NON_PERSISTED_FEATURES,
});
```

## How to run it

```bash
pnpm --filter @dopaminita/frontend-consumer lint
pnpm --filter @dopaminita/frontend-consumer test
pnpm --filter @dopaminita/frontend-consumer arch
pnpm --filter @dopaminita/frontend-consumer build   # tsc -> dist, what the apps consume
```

## Depends on / used by

Depends on `@dopaminita/frontend-core`, `@dopaminita/api-client`, `@dopaminita/shared` and
`inversify`. Used by `apps/web` and `apps/mobile`. Never used by
`apps/admin-web` or `apps/admin-mobile`, which load `@dopaminita/frontend-admin`.
