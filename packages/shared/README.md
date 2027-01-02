# @dopaminita/shared

What the API, the browsers and the iPhone must agree on, said once.

| Import | What is in it |
| --- | --- |
| `@dopaminita/shared/constants/lock` | the limits of a lock (how long it opens, how long a PIN lives, how many tries), the services that can be blocked, the plush friends |
| `…/schemas/lock`, `…/guardian`, `…/auth`, `…/profile`, `…/domain-name` | Zod schemas: the API validates with them, the forms too |
| `…/permissions`, `…/scopes` | what an admin may do, and what a credential may |
| `…/types` | `ProblemDetails`, `ClientCapabilities` |

`@dopaminita/shared` has all of it, for the API. A browser imports the narrow paths,
never the root: the root brings the permission engine along.

The iPhone takes the constants from here too, through
`apps/ios/scripts/resources.mjs`.

```bash
pnpm --filter @dopaminita/shared test
pnpm --filter @dopaminita/shared build   # everybody else reads dist/
```
