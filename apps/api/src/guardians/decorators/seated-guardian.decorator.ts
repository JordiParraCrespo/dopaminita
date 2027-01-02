import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { GuardianRequest, SeatedGuardian } from '../guards/guardian.guard';

/** The guardian `GuardianGuard` admitted, and the browser they are on. */
export const Seated = createParamDecorator(
  (_: unknown, context: ExecutionContext): SeatedGuardian => {
    const { seated } = context.switchToHttp().getRequest<GuardianRequest>();
    if (!seated) throw new Error('@Seated() needs GuardianGuard on the route');
    return seated;
  },
);
