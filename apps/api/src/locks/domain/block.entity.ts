import { randomUUID } from 'node:crypto';
import {
  AggregateRoot,
  ArgumentInvalidException,
  type CreateEntityProps,
} from '@dopaminita/backend-ddd';
import {
  BLOCK_SERVICES,
  type BlockService,
  CUSTOM_SERVICE,
  SERVICES,
  type ServiceKey,
} from '@dopaminita/shared';
import { BlockChangedDomainEvent } from './events/block-changed.domain-event';

export interface BlockProps {
  ownerId: string;
  name: string;
  service: BlockService;
  domains: string[];
  /** The iPhone has apps chosen for this. Which ones, only the iPhone knows. */
  onPhone: boolean;
}

export interface AddBlock {
  ownerId: string;
  name: string;
  service: BlockService;
  domains?: string[];
}

export interface EditBlock {
  name?: string;
  domains?: string[];
  onPhone?: boolean;
}

/** One thing that is out of reach: an app, its sites, or both. */
export class BlockEntity extends AggregateRoot<BlockProps> {
  static create(create: CreateEntityProps<BlockProps>): BlockEntity {
    return new BlockEntity(create);
  }

  static add({ ownerId, name, service, domains }: AddBlock): BlockEntity {
    const block = new BlockEntity({
      id: randomUUID(),
      props: {
        ownerId,
        name,
        service,
        domains:
          service === CUSTOM_SERVICE
            ? (domains ?? [])
            : [...SERVICES[service as ServiceKey].domains],
        onPhone: false,
      },
    });
    block.raise('added', 'the activity list shows what is blocked');
    return block;
  }

  get ownerId(): string {
    return this.props.ownerId;
  }

  get name(): string {
    return this.props.name;
  }

  get service(): BlockService {
    return this.props.service;
  }

  get domains(): readonly string[] {
    return this.props.domains;
  }

  get onPhone(): boolean {
    return this.props.onPhone;
  }

  /**
   * Whether `edit` would leave less blocked than before: a site or the iPhone's
   * apps taken out. A new name counts, because the name is what a guardian is
   * asked about: TikTok called Duolingo is TikTok open for an hour.
   */
  loosensWith({ name, domains, onPhone }: EditBlock): boolean {
    const next = domains && new Set(domains);
    return (
      (name !== undefined && name !== this.props.name) ||
      (next !== undefined && this.props.domains.some((domain) => !next.has(domain))) ||
      (this.props.onPhone && onPhone === false)
    );
  }

  edit({ name, domains, onPhone }: EditBlock): void {
    const before = JSON.stringify([this.props.name, this.props.domains]);
    if (name !== undefined) this.props.name = name;
    // A known service's sites are ours to keep current, not the person's.
    if (domains !== undefined && this.props.service === CUSTOM_SERVICE)
      this.props.domains = domains;
    if (onPhone !== undefined) this.props.onPhone = onPhone;
    this.setUpdatedAt(new Date());
    this.validate();
    if (JSON.stringify([this.props.name, this.props.domains]) !== before) {
      this.raise('changed', 'the activity list shows what changed');
    }
  }

  remove(): void {
    this.raise('removed', 'the guardians have to know what is no longer blocked');
  }

  private raise(change: 'added' | 'changed' | 'removed', reason: string): void {
    this.addEvent(
      new BlockChangedDomainEvent({
        aggregateId: this.id,
        ownerId: this.props.ownerId,
        change,
        name: this.props.name,
        reason,
      }),
    );
  }

  public validate(): void {
    if (!this.props.name.trim()) throw new ArgumentInvalidException('A block needs a name');
    if (!BLOCK_SERVICES.includes(this.props.service)) {
      throw new ArgumentInvalidException(`Unknown service: ${this.props.service}`);
    }
  }
}
