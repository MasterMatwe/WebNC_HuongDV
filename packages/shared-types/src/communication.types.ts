export type NotificationType =
  | 'BOOKING_CREATED'
  | 'BOOKING_CONFIRMED'
  | 'BOOKING_CANCELLED'
  | 'PAYMENT_SUCCESS'
  | 'PAYMENT_REFUNDED'
  | 'NEW_REVIEW'
  | 'REVIEW_REPLY'
  | 'NEW_MESSAGE'
  | 'SYSTEM';

export interface NotificationItem {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationsListResponse {
  items: NotificationItem[];
  unreadCount: number;
}

export interface ChatParticipant {
  userId: string;
  name: string;
  role: 'GUEST' | 'HOST' | 'ADMIN';
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  content: string;
  createdAt: string;
}

export interface ChatConversation {
  id: string;
  homestayId: string;
  homestayTitle: string;
  participants: ChatParticipant[];
  lastMessagePreview?: string;
  lastMessageAt: string;
  createdAt: string;
}
