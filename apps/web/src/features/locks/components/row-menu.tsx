import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  IconButton,
} from '@dopaminita/design-system-web';
import { Ellipsis, type LucideIcon } from '@dopaminita/design-system-web/icons';

export interface RowAction {
  label: string;
  icon: LucideIcon;
  isDestructive?: boolean;
  isDisabled?: boolean;
  onChoose: () => void;
}

/** What can be done with one row of a list. */
export function RowMenu({ label, actions }: { label: string; actions: readonly RowAction[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<IconButton type="button" aria-label={label} />}>
        <Ellipsis className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {actions.map(({ label: name, icon: Icon, isDestructive, isDisabled, onChoose }) => (
          <DropdownMenuItem
            key={name}
            variant={isDestructive ? 'destructive' : 'default'}
            disabled={isDisabled}
            onClick={onChoose}
          >
            <Icon />
            {name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
