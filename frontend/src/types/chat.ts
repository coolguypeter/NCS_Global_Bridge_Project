import type { UserProfile } from './user';

export interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

export interface ChatParticipant {
  room_id: string;
  user_id: string;
  joined_at: string;
  profile?: UserProfile;
}

export interface ChatRoom {
  id: string;
  created_at: string;
  updated_at: string;
  type: '1to1' | 'meetup' | 'club';
  title?: string;
  participants?: ChatParticipant[];
  last_message?: ChatMessage;
}

// For UI convenience
export interface ChatRoomDisplay {
  id: string;
  type: '1to1' | 'meetup' | 'club';
  title?: string;
  otherParticipant?: UserProfile;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount: number;
}
