import { Injectable, Logger } from '@nestjs/common';
import { DomainEvent } from '@homestay/shared-types';

export const EVENT_PUBLISHER = Symbol('EVENT_PUBLISHER');

/**
 * Port for publishing domain events to a Message Broker.
 * Swap ConsoleEventPublisher with RabbitMQ / Kafka publisher in future phases.
 */
export interface IEventPublisher {
  publish<TType extends string, TPayload>(
    event: DomainEvent<TType, TPayload>
  ): Promise<void>;
}

@Injectable()
export class ConsoleEventPublisher implements IEventPublisher {
  private readonly logger = new Logger('DomainEventBus');

  async publish<TType extends string, TPayload>(
    event: DomainEvent<TType, TPayload>
  ): Promise<void> {
    this.logger.log(
      `[EVENT EMITTED] ${event.type} (id=${event.eventId}) -> ${JSON.stringify(event.payload)}`
    );
  }
}
