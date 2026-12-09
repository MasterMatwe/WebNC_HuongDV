import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  NotificationItem,
  NotificationsListResponse,
  NotificationType,
} from '@homestay/shared-types';
import { RealtimeService } from '../realtime/realtime.service';
import { SqliteMap } from '@homestay/shared-database';

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
}

@Injectable()
export class NotificationService implements OnModuleInit {
  private readonly logger = new Logger(NotificationService.name);
  private readonly items = new SqliteMap<NotificationItem>(
    'notifications',
    ['userId', 'read', 'createdAt'],
    [],
    ['read']
  );

  constructor(
    @Inject(RealtimeService) private readonly realtime: RealtimeService
  ) {}

  onModuleInit(): void {
    if (this.items.size > 0) return;

    const now = Date.now();
    const seeds: NotificationItem[] = [
      {
        id: 'noti_seed_01',
        userId: 'usr_demo_guest_01',
        type: 'BOOKING_CONFIRMED',
        title: 'Đơn đặt phòng AS-DEMO-001 đã được xác nhận',
        message:
          'Chủ homestay Trần Quốc Bảo đã xác nhận lịch nghỉ tại Nhà Gỗ Thông Reo (Đà Lạt).',
        link: '/bookings',
        read: false,
        createdAt: new Date(now - 3600_000).toISOString(),
      },
      {
        id: 'noti_seed_02',
        userId: 'usr_demo_host_01',
        type: 'NEW_REVIEW',
        title: 'Đánh giá 5★ mới cho Nhà Gỗ Thông Reo',
        message:
          'Nguyễn Minh Anh vừa để lại đánh giá 5 sao cho không gian nghỉ dưỡng của bạn.',
        link: '/homestays/hst_dalat_01',
        read: false,
        createdAt: new Date(now - 7200_000).toISOString(),
      },
    ];
    for (const s of seeds) {
      this.items.set(s.id, s);
    }
    this.logger.log(
      `In-Memory Notification Store initialized with ${seeds.length} sample notifications`
    );
  }

  create(input: CreateNotificationInput): NotificationItem {
    const item: NotificationItem = {
      id: `noti_${randomUUID().slice(0, 12)}`,
      userId: input.userId,
      type: input.type,
      title: input.title,
      message: input.message,
      link: input.link,
      read: false,
      createdAt: new Date().toISOString(),
    };
    this.items.set(item.id, item);
    this.realtime.emitNotification(item);
    this.logger.log(
      `[NOTIFICATION DISPATCHED] user=${item.userId} type=${item.type} title="${item.title}"`
    );
    return item;
  }

  listForUser(userId: string): NotificationsListResponse {
    const list = Array.from(this.items.values())
      .filter((n) => n.userId === userId)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    const unreadCount = list.filter((n) => !n.read).length;
    return { items: list, unreadCount };
  }

  markRead(id: string, userId: string): NotificationItem {
    const item = this.items.get(id);
    if (!item || item.userId !== userId) {
      throw new NotFoundException('Không tìm thấy thông báo');
    }
    item.read = true;
    this.items.set(item.id, item);
    this.realtime.emitNotificationRead(userId, id);
    return item;
  }

  markAllRead(userId: string): { updated: number } {
    let updated = 0;
    for (const item of this.items.values()) {
      if (item.userId === userId && !item.read) {
        item.read = true;
        this.items.set(item.id, item);
        updated += 1;
      }
    }
    if (updated > 0) {
      this.realtime.emitNotificationsReadAll(userId);
    }
    return { updated };
  }

  count(): number {
    return this.items.size;
  }
}
