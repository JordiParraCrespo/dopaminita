/**
 * Shared web icon set.
 *
 * The design system owns the icon library so that apps depend on a single,
 * centrally-versioned set instead of each declaring `lucide-react` themselves.
 * Import icons from `@dopaminita/design-system-web/icons` rather than `lucide-react`
 * directly — this keeps web and mobile aligned on one icon surface exposed by
 * the design system (`@dopaminita/design-system-mobile/icons` mirrors it).
 *
 * @example
 * ```tsx
 * import { Flame } from '@dopaminita/design-system-web/icons';
 *
 * <Flame className="size-4" />
 * ```
 */
export * from 'lucide-react';
export type { LucideIcon, LucideProps } from 'lucide-react';
