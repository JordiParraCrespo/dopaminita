import { cn } from '@dopaminita/design-system-web';
import { SERVICE_GLYPHS } from '@dopaminita/design-system-web/glyphs';
import type { BlockService } from '@dopaminita/shared/constants/lock';

/**
 * A blocked app, as it looks on a phone: its mark on its colour. One the owner
 * named shows its first letter.
 */
export function ServiceIcon({
  service,
  name,
  className,
}: {
  service: BlockService;
  name: string;
  className?: string;
}) {
  const shape = cn(
    '@container inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[27%]',
    className,
  );

  if (service === 'custom') {
    return (
      <span aria-hidden="true" className={cn(shape, 'bg-track-off font-semibold text-ink-900')}>
        <span className="text-[52cqw]">{[...name.trim()][0]?.toUpperCase()}</span>
      </span>
    );
  }

  const { path, tile, ink } = SERVICE_GLYPHS[service];
  return (
    <span aria-hidden="true" className={shape} style={{ background: tile }}>
      <svg viewBox="0 0 24 24" className="size-[56%]" fill={ink} role="presentation">
        <path d={path} />
      </svg>
    </span>
  );
}
