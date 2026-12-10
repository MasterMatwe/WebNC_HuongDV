import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import mongoose, { Connection, Model, Schema } from 'mongoose';
import {
  ChatConversation,
  ChatMessage,
  ChatParticipant,
  NotificationItem,
} from '@homestay/shared-types';

const notificationSchema = new Schema<NotificationItem>(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String },
    read: { type: Boolean, default: false, index: true },
    createdAt: { type: String, required: true },
  },
  { collection: 'notifications', versionKey: false }
);
notificationSchema.index({ userId: 1, createdAt: -1 });

const participantSchema = new Schema<ChatParticipant>(
  {
    userId: { type: String, required: true },
    name: { type: String, required: true },
    role: { type: String, enum: ['GUEST', 'HOST', 'ADMIN'], required: true },
  },
  { _id: false }
);

const conversationSchema = new Schema<ChatConversation>(
  {
    id: { type: String, required: true, unique: true, index: true },
    homestayId: { type: String, required: true, index: true },
    homestayTitle: { type: String, required: true },
    participants: { type: [participantSchema], required: true },
    lastMessagePreview: { type: String },
    lastMessageAt: { type: String, required: true, index: true },
    createdAt: { type: String, required: true },
  },
  { collection: 'conversations', versionKey: false }
);
conversationSchema.index({ 'participants.userId': 1, lastMessageAt: -1 });

const messageSchema = new Schema<ChatMessage>(
  {
    id: { type: String, required: true, unique: true, index: true },
    conversationId: { type: String, required: true, index: true },
    senderId: { type: String, required: true },
    senderName: { type: String, required: true },
    content: { type: String, required: true },
    createdAt: { type: String, required: true },
  },
  { collection: 'messages', versionKey: false }
);
messageSchema.index({ conversationId: 1, createdAt: 1 });

function stripId<T>(doc: unknown): T | null {
  if (!doc || typeof doc !== 'object') return null;
  const { _id: _omit, __v: _omitV, ...rest } = doc as Record<string, unknown>;
  void _omit;
  void _omitV;
  return rest as unknown as T;
}

@Injectable()
export class MongoCommunicationRepository
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(MongoCommunicationRepository.name);
  private connection!: Connection;
  private notificationModel!: Model<NotificationItem>;
  private conversationModel!: Model<ChatConversation>;
  private messageModel!: Model<ChatMessage>;

  async onModuleInit(): Promise<void> {
    const uri =
      process.env.COMMUNICATION_MONGO_URI ||
      process.env.MONGODB_URI ||
      'mongodb://127.0.0.1:27017/anstay';

    this.connection = await mongoose
      .createConnection(uri, {
        serverSelectionTimeoutMS: 10000,
      })
      .asPromise();

    this.notificationModel = this.connection.model<NotificationItem>(
      'Notification',
      notificationSchema
    );
    this.conversationModel = this.connection.model<ChatConversation>(
      'Conversation',
      conversationSchema
    );
    this.messageModel = this.connection.model<ChatMessage>(
      'Message',
      messageSchema
    );

    await Promise.all([
      this.notificationModel.createIndexes(),
      this.conversationModel.createIndexes(),
      this.messageModel.createIndexes(),
    ]);

    this.logger.log(
      'MongoDB Communication Repository connected (collections: notifications, conversations, messages)'
    );
  }

  async onModuleDestroy(): Promise<void> {
    if (this.connection) {
      await this.connection.close();
    }
  }

  getDriverName(): string {
    return 'mongodb (mongoose) + Socket.IO';
  }

  // Notifications
  async createNotification(item: NotificationItem): Promise<NotificationItem> {
    await this.notificationModel.create(item);
    return item;
  }

  async listNotificationsByUser(userId: string): Promise<NotificationItem[]> {
    const docs = await this.notificationModel
      .find({ userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    return docs
      .map((d) => stripId<NotificationItem>(d))
      .filter((n): n is NotificationItem => n !== null);
  }

  async markNotificationRead(
    id: string,
    userId: string
  ): Promise<NotificationItem | null> {
    const updated = await this.notificationModel
      .findOneAndUpdate(
        { id, userId },
        { $set: { read: true } },
        { new: true }
      )
      .lean();
    return stripId<NotificationItem>(updated);
  }

  async markAllNotificationsRead(userId: string): Promise<number> {
    const res = await this.notificationModel.updateMany(
      { userId, read: false },
      { $set: { read: true } }
    );
    return res.modifiedCount;
  }

  async countNotifications(): Promise<number> {
    return this.notificationModel.countDocuments();
  }

  // Chat Conversations & Messages
  async listConversationsByUser(userId: string): Promise<ChatConversation[]> {
    const docs = await this.conversationModel
      .find({ 'participants.userId': userId })
      .sort({ lastMessageAt: -1 })
      .lean();
    return docs
      .map((d) => stripId<ChatConversation>(d))
      .filter((c): c is ChatConversation => c !== null);
  }

  async findConversationById(id: string): Promise<ChatConversation | null> {
    const doc = await this.conversationModel.findOne({ id }).lean();
    return stripId<ChatConversation>(doc);
  }

  async findConversationByHomestayAndUsers(
    homestayId: string,
    userIdA: string,
    userIdB: string
  ): Promise<ChatConversation | null> {
    const doc = await this.conversationModel
      .findOne({
        homestayId,
        $and: [
          { 'participants.userId': userIdA },
          { 'participants.userId': userIdB },
        ],
      })
      .lean();
    return stripId<ChatConversation>(doc);
  }

  async createConversation(
    conv: ChatConversation
  ): Promise<ChatConversation> {
    await this.conversationModel.create(conv);
    return conv;
  }

  async updateConversationLastMessage(
    conversationId: string,
    preview: string,
    lastMessageAt: string
  ): Promise<ChatConversation | null> {
    const updated = await this.conversationModel
      .findOneAndUpdate(
        { id: conversationId },
        { $set: { lastMessagePreview: preview, lastMessageAt } },
        { new: true }
      )
      .lean();
    return stripId<ChatConversation>(updated);
  }

  async listMessagesByConversation(
    conversationId: string
  ): Promise<ChatMessage[]> {
    const docs = await this.messageModel
      .find({ conversationId })
      .sort({ createdAt: 1 })
      .lean();
    return docs
      .map((d) => stripId<ChatMessage>(d))
      .filter((m): m is ChatMessage => m !== null);
  }

  async createMessage(msg: ChatMessage): Promise<ChatMessage> {
    await this.messageModel.create(msg);
    return msg;
  }

  async getChatStats(): Promise<{
    totalConversations: number;
    totalMessages: number;
  }> {
    const [totalConversations, totalMessages] = await Promise.all([
      this.conversationModel.countDocuments(),
      this.messageModel.countDocuments(),
    ]);
    return { totalConversations, totalMessages };
  }
}
