import { briefly } from '@dopaminita/backend-ddd';
import { QUEUE_NAMES } from '@dopaminita/shared';
import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import type { OnApplicationBootstrap } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import type { Queue } from 'bullmq';
import { ReportMissingDevicesCommand } from '../commands/report-missing-devices/report-missing-devices.command';

const EVERY_HOUR = 60 * 60 * 1000;

/** Looks for devices that went quiet, once an hour however many replicas there are. */
@Processor(QUEUE_NAMES.DEVICES)
export class MissingDevicesProcessor extends WorkerHost implements OnApplicationBootstrap {
  constructor(
    @InjectQueue(QUEUE_NAMES.DEVICES) private readonly queue: Queue,
    private readonly commandBus: CommandBus,
  ) {
    super();
  }

  /** The API answers nobody until this ends, so it does not wait for a Redis that is away. */
  async onApplicationBootstrap(): Promise<void> {
    await briefly(
      this.queue.upsertJobScheduler(
        'report-missing',
        { every: EVERY_HOUR },
        { opts: { removeOnComplete: 1, removeOnFail: 10 } },
      ),
    );
  }

  async process(): Promise<void> {
    await this.commandBus.execute(new ReportMissingDevicesCommand());
  }
}
