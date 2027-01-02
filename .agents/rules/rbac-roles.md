---
paths:
  - "apps/api/**/*"
  - "packages/shared/**/*"
---

# Roles & Authorization (RBAC) Rules

> **The kernel.** Row-level authorization lives in `@dopaminita/backend-authz`
> (`packages/backend/authz`) — the resource registry, `AccessScope`, the SQL
> predicate generator, the scoped repository base and the containment checks.
> Read its README before adding a resource; the two-step recipe there
> (`defineResource` + `ScopedRepositoryBase`) is the whole interface, worked
> through there on an example resource.
>
> Three rules that are easy to break and hard to notice:
>
> - **Every route declares its intent.** `@CheckPolicies` for a capability, or
>   `@NoPolicy('reason')` for a deliberate exemption. `PoliciesGuard` rejects a
>   route that declares neither, and `route-policy-coverage.spec.ts` fails the
>   build.
> - **Never cache structural scope.** Team membership is written by Better Auth
>   outside any application transaction, so nothing invalidates it. Role *rules*
>   are cached on `organization.roleVersion`, bumped in the same transaction as
>   the write.
> - **Nobody grants what they do not hold.** `RoleGrantPolicy` enforces it on
>   role writes and assignments; `canGrantScope` on access grants. Role
>   containment respects conditions: a rule someone holds only for their
>   organization (`{ organizationId: '${activeOrganizationId}' }`) lets them
>   grant that rule or a narrower one, never the unconditioned rule or another
>   organization's id. A type-level `ability.can(action, subject)` is not a
>   containment check.

Authorization is **database-backed and admin-managed** (dynamic RBAC). Roles and
their permissions live in the `role` table (not in code); a user's effective
permissions are the **union of every role assigned to them** via the `user_role`
join. CASL turns those permissions into an ability that guards check.

Do **not** reintroduce a hardcoded role→permission switch. The legacy
`defineAbilitiesFor(role)` helper remains only as a fallback/ frontend
convenience — application authorization goes through the database.

## Where things live

| Concern                             | Location                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------- |
| Permission/ability building (CASL)  | `packages/shared/src/permissions` (`defineAbilitiesFromPermissions`)                        |
| Role Zod schemas                    | `packages/shared/src/schemas/role.schema.ts`                                                |
| Roles module (aggregate, use cases) | `apps/api/src/roles/`                                                                       |
| Effective-ability resolution        | `apps/api/src/auth/application/ability.port.ts` (port), `roles/application/ability.factory.ts` |
| Route guard + policy decorator      | `apps/api/src/auth/guards/policies.guard.ts`, `auth/decorators/check-policies.decorator.ts` |

## Data model

- **`RoleEntity`** (aggregate) — `name` (unique, immutable), `description`,
  `isSystem`, and `permissions: Permission[]` (a value object), persisted as a
  `jsonb` column on the `role` table.
- **`user_role`** — many-to-many join (`userId`, `roleId`); a user may hold
  several roles.
- **System roles** (`admin`, `user`) are seeded by the migration and **cannot be
  deleted or renamed** (`isSystem = true`). Their permissions can still be edited.
- `Role` (in `@dopaminita/shared`) is a plain `string` — role names are dynamic.

## Permission shape

A permission is a CASL rule (`PermissionDefinition` in `@dopaminita/shared`):

```ts
interface PermissionDefinition {
  action: string; // free-form, e.g. 'read' | 'create' | 'manage'
  subject: string; // free-form, e.g. 'User' | 'Article' | 'all'
  conditions?: Record<string, unknown>; // resource scoping (see below)
  fields?: string[]; // restrict to specific attributes
  inverted?: boolean; // turns the rule into a `cannot`
  reason?: string;
}
```

`action`/`subject` are **free-form strings** so admins can author permissions for
any resource. The well-known values live in `KNOWN_ACTIONS` / `KNOWN_SUBJECTS`
(convenience only — they do not constrain what can be stored). `manage` is CASL's
wildcard action; `all` is its wildcard subject (admins get `manage all`).

## Protecting an endpoint

Add the guards and a policy. The guard resolves the caller's ability from their
roles and checks the rule:

```ts
@UseGuards(ApiAuthGuard, PoliciesGuard)
@Controller("articles")
export class PublishArticleHttpController {
  @Post(":id/publish")
  @Version("1")
  @CheckPolicies({ action: "update", subject: "Article" })
  async publish(/* ... */) {}
}
```

- `ApiAuthGuard` authenticates a session cookie or a scoped credential
  and populates `request.user` / `request.session`.
- `PoliciesGuard` asks for the ability through the `AbilityPort` (the `ABILITY`
  token in `auth.di-tokens.ts`, bound by `RolesModule` to `AbilityFactory`),
  handing it `{ user, session }` — never the request — for the organization the
  route names (`@OrganizationScoped`) or else the session's active one. It
  checks every `@CheckPolicies` rule and attaches the ability to
  `request.ability`. The ability is memoized per request **per organization**:
  a later caller in the same request (`AccessScopeInterceptor`) that resolves
  the same organization reuses it, one that resolves another builds its own.
- **No `@CheckPolicies` ⇒ rejected.** A route that declares neither
  `@CheckPolicies` nor `@NoPolicy('reason')` fails closed with
  `AUTHZ_002` (`ROUTE_HAS_NO_POLICY`, a 500: a programming error), and `route-policy-coverage.spec.ts` fails the build.
  A route any authenticated caller may reach (e.g. `GET /users/me`) says so
  with `@NoPolicy('reason')`.
- Anything else that needs an ability — a handler checking what a caller may
  grant, a query serving effective permissions — injects `ABILITY` too
  (`createForUser` / `permissionsForUser`). `RolesModule` exports the token,
  not `AbilityFactory`.

### An endpoint a client gates a destination on declares its rules once

Some endpoints are the thing a client hides a link behind, such as the roles.
Their `@CheckPolicies` is declared once, in
`ENDPOINT_POLICIES` (`packages/shared/src/permissions/endpoint-policies.ts`),
and asserted by `apps/api/src/auth/__tests__/endpoint-policies.spec.ts`: it
checks the handler exists, that it is mounted at the path the catalog names,
and that its `@CheckPolicies` is exactly the rule list there. Change the policy
on one of those handlers and the test fails until the catalog says the same
thing — which is the point: a policy added to a controller would otherwise
leave a client offering a link that could only answer 403, and nothing in the
build would notice. `GET /users/me/permissions` serves the caller's effective
rules so the client can apply the same catalog.

The catalog is keyed by **endpoint**, and holds no client's route paths: a URL
belongs to the app that mounts it. A nav row that gates on one of these reads
`ENDPOINT_POLICIES[<endpoint>]` where the row is declared.

If an endpoint's data moves to a different handler, move its entry in
`HANDLERS` there too. The test is only as honest as the handler it is pointed
at.

### Resource scoping (own-resource checks)

The guard only checks **action + subject** (type level) — it does not see the
concrete entity. For "only your own X" rules, store a condition with a
`${...}` placeholder and enforce it in the handler against the loaded entity:

```ts
// permission stored on a role:
{ action: 'update', subject: 'Article', conditions: { authorId: '${user.id}' } }

// in the handler, using the ability the guard attached:
import { subject } from '@casl/ability';
if (!request.ability.can('update', subject('Article', article))) {
  throw new ForbiddenException();
}
```

`${user.id}` is interpolated from the authenticated principal when the ability
is built. The principal is only `{ id, role }` (`AbilityPrincipal`), so no other
`user.*` path resolves.

CASL evaluates a fixed list of operators and answers "no match" to the rest,
silently: a deny written with `$or` denied nothing. So:

- **A role write refuses what the engine cannot evaluate** (`permissionInputSchema`,
  over `permissions/conditions.ts`): a compound operator (`$or`, `$and`, `$nor`,
  `$not`), an unknown one, one with the wrong kind of value, a nested object (use
  a dotted path), and any placeholder but `${user.id}`, `${user.role}`,
  `${activeOrganizationId}` and `${activeTeamId}`, the four every ability the API
  builds resolves. An alternative is a second rule. The API passes an ability no
  `scope`, so a project that wants `${scope.*}` in a stored role passes one in
  `AbilityFactory` and adds the paths to `ROLE_CONDITION_PLACEHOLDERS`.
- **A stored rule that cannot be evaluated fails closed**: an allow grants
  nothing, a deny denies its whole action and subject (its `fields`, when it
  names some). `permissionSchema` still reads one, so it can be corrected.
- A new operator goes in the list in `conditions.ts` only with a case in
  `conditions.spec.ts`, which runs each against the real engine.

## Adding a new protected resource

1. Pick a `subject` string (e.g. `'Invoice'`) and annotate the endpoints with
   `@CheckPolicies({ action, subject })`.
2. Optionally add it to `KNOWN_SUBJECTS` in `@dopaminita/shared` for discoverability.
3. Grant access by adding permissions to a role through the API — **no code
   change is needed to authorize a role**. Admins (`manage all`) pass by default.

## Managing roles & assignments (admin-only API)

| Method & path                   | Purpose                                    |
| ------------------------------- | ------------------------------------------ |
| `POST /v1/roles`                | Create a custom role in the active organization (`ROLE_008` without one; a platform admin with none creates a global role) |
| `GET /v1/roles`                 | List roles (paginated, `?search=`)         |
| `GET /v1/roles/:id`             | Get a role                                 |
| `PATCH /v1/roles/:id`           | Update description and/or permissions      |
| `PUT /v1/roles/:id/permissions` | Replace a role's permission set (granular) |
| `DELETE /v1/roles/:id`          | Delete a custom role (system roles 403)    |
| `GET /v1/users/:userId/roles`   | List a user's assigned roles               |
| `PUT /v1/users/:userId/roles`   | Replace a user's assigned roles            |

Role endpoints are gated by `Role` policies (`create`/`read`/`update`/`delete`);
assignment endpoints by `manage User`. New sign-ups are assigned the default
`user` role; the migration seeds the system roles and backfills existing users
from the legacy `user.role` column.

## Wiring notes

- `RolesModule` is `@Global` so its `ABILITY` binding (needed by
  `PoliciesGuard` in every feature module) and the repository ports are
  available app-wide without circular module imports. It exports the token
  only; no other module imports `roles/application/ability.factory.ts`, and
  `pnpm arch` (`no-cross-module-internals`) fails one that does.
- The roles module follows the standard DDD-Hexagon layout
  (`nestjs-architecture.md`); permission editing goes through domain methods
  (`RoleEntity.replacePermissions`), never by mutating ORM records directly.
- A role is changed inside `RoleRepositoryPort.edit(id, change)`, which applies
  the change to the locked row; there is no `save`, because a copy loaded
  earlier would write back a permission revoked meanwhile. A write that
  **replaces** a person's assignments locks their `user` row first
  (`lockAssignmentsOf`): two replacements that each delete what they see and
  insert their own leave both sets.
- After changing role/assignment endpoints, run `pnpm generate:api-client`.

## The super-admin (Better Auth's `admin` plugin)

Configured in `apps/api/src/auth/infrastructure/better-auth.config.ts`; its
routes live under `/api/auth/admin/*`, not in NestJS controllers.

- **It is gated by the `role` column of the user** (`adminRoles:
  ['superadmin', 'admin']`): list, ban, impersonate, set a role. `set-role` (and
  a `role` on create or update) is the `superadmin`'s alone: an `admin` holding
  it could make itself one (`admin-roles.util.ts`). `BETTER_AUTH_ADMIN_USER_IDS`
  names break-glass super-admins by id. This is **separate** from CASL, which
  governs the app's own REST routes.
- **An `admin` never touches a superadmin**: an account whose `user.role` names
  `superadmin`, or one `BETTER_AUTH_ADMIN_USER_IDS` names. Permissions say what a
  caller may do, never to whom, so each door asks
  (`auth/domain/superadmin-protection.policy.ts` is the rule):
  - `/api/auth/admin/*` and `auth.api.*`: `protectSuperadmins` wraps the admin
    plugin and refuses with `SUPERADMIN_PROTECTED`. It finds the account by
    `userId` or `sessionToken` in the body; `superadmin-guard.util.spec.ts`
    fails when a Better Auth upgrade names it another way. It also refuses an
    account id sent in `data` (`ACCOUNT_ID_NOT_SETTABLE`): a deleted
    break-glass id would otherwise be free to take.
  - A command that writes to somebody else's account takes the caller as
    `actorId` and asks `AccountChangePort` (`ACCOUNT_CHANGE`, exported by
    `UsersModule`) before it writes: `USER_005`.
  - The global `superadmin` role is edited by a superadmin only
    (`RoleGrantPolicy.assertCanModify`, `ROLE_009`).
- **Two role stores, kept in step.** `set-role` writes the single `user.role`
  column; the app's roles live in the `user_role` join. `AbilityFactory` builds
  the ability from the **union** of both. A superadmin is the exception: their
  ability comes from the global `superadmin` role alone, because a deny beats
  every allow and an `admin` may edit the roles everybody holds.
- **Lockout protection.** A system role that grants `manage all` cannot have that
  rule removed (`RoleErrors.ADMIN_LOCKOUT`, through `RoleEntity.grantsFullAccess`).

## Organizations: the columns are there, and nothing sets them

`user_role.organizationId`, the session's `activeOrganizationId` and the
`${activeOrganizationId}` placeholder let a role hold inside one organization
only. Dopaminita has none: every assignment is global, and a lock belongs to one
person. Do not build on them without deciding to have organizations first.
