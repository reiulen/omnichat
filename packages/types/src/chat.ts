export type ConversationStatus = 'OPEN' | 'BOT' | 'PENDING' | 'RESOLVED' | 'SNOOZED' | 'SPAM'
export type ConversationPriority = 'URGENT' | 'HOT' | 'NORMAL' | 'LOW'
export type MessageDirection = 'INBOUND' | 'OUTBOUND'
export type MessageSender = 'CUSTOMER' | 'AGENT' | 'AI' | 'SYSTEM'
export type MessageStatus = 'PENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED'

export type MessageType =
  | 'TEXT' | 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT'
  | 'LOCATION' | 'STICKER' | 'TEMPLATE'
  | 'INTERACTIVE_BUTTON' | 'INTERACTIVE_LIST'
  | 'PRODUCT_CARD' | 'ORDER_CARD' | 'PAYMENT_LINK'
  | 'SYSTEM_NOTE'
