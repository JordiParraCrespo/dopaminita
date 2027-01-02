import { BRAND_PATHS, type Brand } from '@dopaminita/design-system-web/glyphs';

/** A brand's mark in the colour of the text beside it. */
export function BrandIcon({ brand, className }: { brand: Brand; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      role="presentation"
      className={className ?? 'size-4 shrink-0'}
    >
      <path d={BRAND_PATHS[brand]} />
    </svg>
  );
}
