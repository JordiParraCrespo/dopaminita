import { Button } from '@dopaminita/design-system-web';

/** One way around the lock, and the button that shuts it. */
export function DoorwayRow({
  text,
  action,
  onShut,
}: {
  text: string;
  action: string;
  onShut: () => void;
}) {
  return (
    <li className="flex items-center gap-4 px-4 py-3 first:pt-0 last:pb-0 text-sm leading-normal text-pretty text-ink-600">
      <span className="min-w-0 flex-1">{text}</span>
      <Button type="button" variant="secondary" size="sm" onClick={onShut}>
        {action}
      </Button>
    </li>
  );
}
