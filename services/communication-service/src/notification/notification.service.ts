import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  NotificationItem,
  NotificationsListResponse,
  NotificationType,
} from '@homestay/shared-types';
import { RealtimeService } from '../realtime/realtime.service';
import { MongoCommunicationRepository } from '../repositories/mongo-communication.repository';

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @Inject(MongoCommunicationRepository)
    private readonly repo: MongoCommunicationRepository,
    @Inject(RealtimeService) private readonly realtime: RealtimeService
  ) {}

  async create(input: CreateNotificationInput): Promise<NotificationItem> {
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
    await this.repo.createNotification(item);
    this.realtime.emitNotification(item);
    this.logger.log(
      `[NOTIFICATION DISPATCHED] user=${item.userId} type=${item.type} title="${item.title}"`
    );
    return item;
  }

  async listForUser(userId: string): Promise<NotificationsListResponse> {
    const list = await this.repo.listNotificationsByUser(userId);
    const unreadCount = list.filter((n) => !n.read).length;
    return { items: list, unreadCount };
  }

  async markRead(id: string, userId: string): Promise<NotificationItem> {
    const item = await this.repo.markNotificationRead(id, userId);
    if (!item) {
      throw new NotFoundException('Không tìm thấy thông báo');
    }
    this.realtime.emitNotificationRead(userId, id);
    return item;
  }

  async markAllRead(userId: string): Promise<{ updated: number }> {
    const updated = await this.repo.markAllNotificationsRead(userId);
    if (updated > 0) {
      this.realtime.emitNotificationsReadAll(userId);
    }
    return { updated };
  }

  async count(): Promise<number> {
    return this.repo.countNotifications();
  }
}
