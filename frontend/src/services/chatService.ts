import { supabase } from '../lib/supabase';
import type { ChatMessage, ChatRoomDisplay } from '../types/chat';
import type { UserProfile } from '../types/user';
import { getCurrentSessionUser, getCurrentSessionUserId } from './authSession';

console.log('chatService.ts loaded - v2');

const CHAT_ROOM_MESSAGE_LOOKBACK_LIMIT = 300;
const UNREAD_MESSAGE_LOOKBACK_LIMIT = 500;

const toUserProfile = (profile: any): UserProfile => ({
  id: profile.id,
  email: profile.email,
  name: profile.name ?? profile.nickname ?? '',
  student_id: profile.student_id,
  department: profile.department ?? '',
  nationality: profile.nationality ?? '',
  role: profile.role ?? 'international',
  languages: profile.languages ?? [],
  interests: profile.interests ?? [],
  bio: profile.bio ?? null,
  profile_image_url: profile.profile_image_url ?? null,
  created_at: profile.created_at,
  updated_at: profile.updated_at
});

export const chatService = {
  // 1. 친구와 1:1 채팅방 가져오기 또는 생성
  async getOrCreate1to1Room(otherUserId: string): Promise<string> {
    const { data, error } = await supabase.rpc('get_or_create_1to1_chat_room', {
      p_other_user_id: otherUserId
    });

    if (error) throw error;
    return data;
  },

  // 헬퍼 함수: Supabase 응답에서 UserProfile 안전하게 추출
  _extractProfile(participant: any): UserProfile | undefined {
    if (!participant || !participant.profile) return undefined;
    const profile = Array.isArray(participant.profile) ? participant.profile[0] : participant.profile;
    if (!profile) return undefined;
    return toUserProfile(profile);
  },

  // 2. 내 채팅방 목록 조회 (1:1, 번개모임, 소모임 포함)
  async getMyChatRooms(): Promise<ChatRoomDisplay[]> {
    const user = await getCurrentSessionUser();
    if (!user) return [];

    // 1. 참여 중인 방 ID 조회
    const { data: participations, error: partError } = await supabase
      .from('chat_participants')
      .select('room_id, last_read_at')
      .eq('user_id', user.id);

    if (partError || !participations || participations.length === 0) return [];
    const roomIds = participations.map(p => p.room_id);

    // 2. 유효성 검증 (Orphan 방지)
    const [roomsRes, meetupsRes, clubsRes] = await Promise.all([
      supabase.from('chat_rooms').select('id, type, title, updated_at, participants:chat_participants(user_id)').in('id', roomIds).order('updated_at', { ascending: false }),
      supabase.from('meetups').select('chat_room_id').in('chat_room_id', roomIds),
      supabase.from('clubs').select('chat_room_id').in('chat_room_id', roomIds)
    ]);

    if (roomsRes.error || !roomsRes.data) throw roomsRes.error;
    const validMeetupRoomIds = new Set(meetupsRes.data?.map(m => m.chat_room_id) || []);
    const validClubRoomIds = new Set(clubsRes.data?.map(c => c.chat_room_id) || []);

    const allParticipantIds = Array.from(new Set(roomsRes.data.flatMap(r => r.participants?.map((p: any) => p.user_id) || [])));
    const [profilesRes, messagesRes] = await Promise.all([
      supabase.from('public_profiles').select('id, nickname, department, profile_image_url').in('id', allParticipantIds),
      supabase
        .from('messages')
        .select('id, room_id, content, created_at, sender_id')
        .in('room_id', roomIds)
        .order('created_at', { ascending: false })
        .limit(CHAT_ROOM_MESSAGE_LOOKBACK_LIMIT)
    ]);

    const mappedProfiles = profilesRes.data?.map(toUserProfile) || [];

    return roomsRes.data
      .filter(room => {
        if (room.type === 'meetup') return validMeetupRoomIds.has(room.id);
        if (room.type === 'club') return validClubRoomIds.has(room.id);
        return true;
      })
      .map(room => {
        const myPart = participations.find(p => p.room_id === room.id);
        const roomMsgs = (messagesRes.data || []).filter(m => m.room_id === room.id);
        const lastMsg = roomMsgs.length > 0 ? roomMsgs[0] : null;
        const lastRead = myPart?.last_read_at ? new Date(myPart.last_read_at).getTime() : 0;
        const unreadCount = roomMsgs.filter(m => m.sender_id !== user.id && new Date(m.created_at).getTime() > lastRead).length;

        if (room.type === 'meetup' || room.type === 'club') {
          return {
            id: room.id,
            type: room.type,
            title: room.title || (room.type === 'club' ? '소모임 채팅방' : '번개모임 채팅방'),
            lastMessage: lastMsg?.content,
            lastMessageTime: lastMsg?.created_at,
            unreadCount
          } as ChatRoomDisplay;
        } else {
          const otherPartId = room.participants?.find((p: any) => p.user_id !== user.id)?.user_id;
          const profile = mappedProfiles.find(p => p.id === otherPartId);
          return {
            id: room.id,
            type: '1to1' as const,
            otherParticipant: profile,
            lastMessage: lastMsg?.content,
            lastMessageTime: lastMsg?.created_at,
            unreadCount
          } as ChatRoomDisplay;
        }
      });
  },

  async getChatRoom(roomId: string): Promise<ChatRoomDisplay | null> {
    const user = await getCurrentSessionUser();
    if (!user) return null;

    const { data: myPart, error: partError } = await supabase
      .from('chat_participants')
      .select('last_read_at')
      .eq('room_id', roomId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (partError || !myPart) return null;

    const { data: room, error: roomError } = await supabase
      .from('chat_rooms')
      .select('id, type, title, updated_at, participants:chat_participants(user_id)')
      .eq('id', roomId)
      .single();

    if (roomError || !room) throw roomError;

    if (room.type === 'meetup') {
      const { data: meetup } = await supabase
        .from('meetups')
        .select('chat_room_id')
        .eq('chat_room_id', roomId)
        .maybeSingle();
      if (!meetup) return null;
    }

    if (room.type === 'club') {
      const { data: club } = await supabase
        .from('clubs')
        .select('chat_room_id')
        .eq('chat_room_id', roomId)
        .maybeSingle();
      if (!club) return null;
    }

    const participants = (room as any).participants as Array<{ user_id: string }> | undefined;
    const participantIds = participants?.map(p => p.user_id) || [];
    const [profilesRes, messagesRes] = await Promise.all([
      participantIds.length > 0
        ? supabase.from('public_profiles').select('id, nickname, department, profile_image_url').in('id', participantIds)
        : Promise.resolve({ data: [] }),
      supabase
        .from('messages')
        .select('id, room_id, content, created_at, sender_id')
        .eq('room_id', roomId)
        .order('created_at', { ascending: false })
        .limit(UNREAD_MESSAGE_LOOKBACK_LIMIT)
    ]);

    const mappedProfiles = profilesRes.data?.map(toUserProfile) || [];
    const messages = messagesRes.data || [];
    const lastMsg = messages.length > 0 ? messages[0] : null;
    const lastRead = myPart.last_read_at ? new Date(myPart.last_read_at).getTime() : 0;
    const unreadCount = messages.filter(m => m.sender_id !== user.id && new Date(m.created_at).getTime() > lastRead).length;

    if (room.type === 'meetup' || room.type === 'club') {
      return {
        id: room.id,
        type: room.type,
        title: room.title || (room.type === 'club' ? 'Club chat' : 'Meetup chat'),
        lastMessage: lastMsg?.content,
        lastMessageTime: lastMsg?.created_at,
        unreadCount
      };
    }

    const otherPartId = participants?.find(p => p.user_id !== user.id)?.user_id;
    return {
      id: room.id,
      type: '1to1',
      otherParticipant: mappedProfiles.find(p => p.id === otherPartId),
      lastMessage: lastMsg?.content,
      lastMessageTime: lastMsg?.created_at,
      unreadCount
    };
  },

  // 2-2. 전체 읽지 않은 메시지 개수 조회
  async getUnreadCount(userId?: string): Promise<number> {
    const currentUserId = userId || await getCurrentSessionUserId();
    if (!currentUserId) return 0;

    const { data: participations } = await supabase.from('chat_participants').select('room_id, last_read_at').eq('user_id', currentUserId);
    if (!participations || participations.length === 0) return 0;
    const roomIds = participations.map(p => p.room_id);

    const { data: messages } = await supabase
      .from('messages')
      .select('room_id, sender_id, created_at')
      .in('room_id', roomIds)
      .neq('sender_id', currentUserId)
      .order('created_at', { ascending: false })
      .limit(UNREAD_MESSAGE_LOOKBACK_LIMIT);
    if (!messages) return 0;

    let totalUnread = 0;
    participations.forEach(p => {
      const lastRead = p.last_read_at ? new Date(p.last_read_at).getTime() : 0;
      totalUnread += messages.filter(m => m.room_id === p.room_id && new Date(m.created_at).getTime() > lastRead).length;
    });
    return totalUnread;
  },

  // 3. 메시지 내역 조회
  async getMessages(roomId: string, limit = 50): Promise<ChatMessage[]> {
    const { data, error } = await supabase.from('messages').select('*').eq('room_id', roomId).order('created_at', { ascending: true }).limit(limit);
    if (error) throw error;
    return data as ChatMessage[];
  },

  // 4. 메시지 전송
  async sendMessage(roomId: string, content: string): Promise<ChatMessage> {
    const user = await getCurrentSessionUser();
    if (!user) throw new Error('인증 필요');
    const { data, error } = await supabase.from('messages').insert({ room_id: roomId, sender_id: user.id, content }).select().single();
    if (error) throw error;
    await supabase.from('chat_rooms').update({ updated_at: new Date().toISOString() }).eq('id', roomId);
    return data as ChatMessage;
  },

  subscribeToAllMessages(userId: string, callback: (payload: any) => void) {
    return supabase.channel('public:messages').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => { if (payload.new.sender_id !== userId) callback(payload); }).subscribe();
  },

  subscribeToMessages(roomId: string, callback: (payload: any) => void) {
    return supabase.channel(`room:${roomId}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${roomId}` }, callback).subscribe();
  },

  async markAsRead(roomId: string) {
    const user = await getCurrentSessionUser();
    if (!user) return;
    await supabase.from('chat_participants').update({ last_read_at: new Date().toISOString() }).eq('room_id', roomId).eq('user_id', user.id);
  }
};
