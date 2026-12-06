import { ConflictException, Injectable } from '@nestjs/common';

export const BOOKING_LOCK = Symbol('BOOKING_LOCK');

/**
 * Distributed Lock Port for preventing double-booking race conditions.
 * Phase 2 uses InMemoryBookingLock. Swap with Redis Redlock when Redis is connected.
 */
export interface IBookingLock {
  withLock<T>(resourceKey: string, task: () => Promise<T>): Promise<T>;
}

@Injectable()
export class InMemoryBookingLock implements IBookingLock {
  private readonly activeLocks = new Set<string>();

  async withLock<T>(resourceKey: string, task: () => Promise<T>): Promise<T> {
    if (this.activeLocks.has(resourceKey)) {
      throw new ConflictException(
        'Phòng này đang có người khác xử lý đặt chỗ cùng lúc. Vui lòng thử lại sau giây lát.'
      );
    }

    this.activeLocks.add(resourceKey);
    try {
      return await task();
    } finally {
      this.activeLocks.delete(resourceKey);
    }
  }
}
