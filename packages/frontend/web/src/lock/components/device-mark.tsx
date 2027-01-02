import { Smartphone } from '@dopaminita/design-system-web/icons';
import type { DeviceKind } from '@dopaminita/shared/constants/lock';
import { RowMedia } from '../../layout';
import { BrandIcon } from '../../services';

export function DeviceMark({ kind }: { kind: DeviceKind }) {
  return (
    <RowMedia>
      {kind === 'chrome' ? <BrandIcon brand="chrome" /> : <Smartphone aria-hidden="true" />}
    </RowMedia>
  );
}
