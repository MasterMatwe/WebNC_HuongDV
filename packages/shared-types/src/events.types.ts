import { UserRole } from './auth.types';

/**
 * Domain Event Contracts prepared for asynchronous inter-service communication
 * via Message Broker (RabbitMQ / Kafka) in upcoming phases.
 */
export interface DomainEvent<TType extends string, TPayload> {
  eventId: string;
  type: TType;
  occurredAt: string;
  sourceService: string;
  payload: TPayload;
}

export type UserRegisteredEvent = DomainEvent<
  'auth.user.registered',
  {
    userId: string;
    username: string;
    fullName: string;
    email?: string;
    role: UserRole;
    provider: 'local' | 'google' | 'facebook';
  }
>;

export type HomestayEventTypes =
  | 'auth.user.registered'
  | 'homestay.property.published'
  | 'booking.reservation.created'
  | 'payment.transaction.succeeded'
  | 'review.rating.submitted';
