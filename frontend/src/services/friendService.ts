import { supabase } from '../lib/supabase';
import type { FriendRequest, AcceptFriendRequestResponse } from '../types/friend';

export const friendService = {
  // 1. 친구 요청 보내기
  async sendFriendRequest(receiverId: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('인증이 필요합니다.');

    const { error } = await supabase
      .from('friend_requests')
      .insert({
        sender_id: user.id,
        receiver_id: receiverId,
        status: 'pending'
      });

    if (error) {
      if (error.code === '23505') {
        throw new Error('이미 대기 중이거나 처리된 요청이 있습니다.');
      }
      throw error;
    }
  },

  // 2. 받은 친구 요청 목록 조회
  async getReceivedRequests(): Promise<FriendRequest[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('friend_requests')
      .select(`
        *,
        sender:public_profiles!sender_id(*)
      `)
      .eq('receiver_id', user.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw error;
    
    return (data || []).map((req: any) => ({
      ...req,
      sender: req.sender ? {
        ...req.sender,
        name: req.sender.nickname || req.sender.name
      } : null
    })) as FriendRequest[];
  },

  // 3. 보낸 친구 요청 목록 조회
  async getSentRequests(): Promise<FriendRequest[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('friend_requests')
      .select(`
        *,
        receiver:public_profiles!receiver_id(*)
      `)
      .eq('sender_id', user.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data || []).map((req: any) => ({
      ...req,
      receiver: req.receiver ? {
        ...req.receiver,
        name: req.receiver.nickname || req.receiver.name
      } : null
    })) as FriendRequest[];
  },

  // 4. 친구 요청 수락 (RPC 호출)
  async acceptRequest(requestId: string): Promise<AcceptFriendRequestResponse> {
    const { data, error } = await supabase.rpc('accept_friend_request', {
      p_request_id: requestId
    });

    if (error) throw error;
    return data as AcceptFriendRequestResponse;
  },

  // 5. 친구 요청 거절/취소
  async updateRequestStatus(requestId: string, status: 'rejected' | 'cancelled'): Promise<void> {
    const { error } = await supabase
      .from('friend_requests')
      .update({ status })
      .eq('id', requestId);

    if (error) throw error;
  },

  // 6. 친구 삭제 (RPC 호출 + 수동 삭제 Fallback)
  async removeFriend(otherUserId: string): Promise<{ success: boolean; message: string }> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('인증이 필요합니다.');

    try {
      // 우선 RPC 시도
      const { data, error } = await supabase.rpc('remove_friend', {
        p_other_user_id: otherUserId
      });

      // RPC를 찾을 수 없는 경우(404) 등에 대비한 수동 삭제 Fallback
      if (error && (error.message.includes('function') || error.code === 'PGRST202')) {
        console.warn('remove_friend RPC not found, falling back to manual deletion');
        
        // 친구 관계 삭제
        const { error: fError } = await supabase
          .from('friendships')
          .delete()
          .or(`and(user_a_id.eq.${user.id},user_b_id.eq.${otherUserId}),and(user_a_id.eq.${otherUserId},user_b_id.eq.${user.id})`);
        
        if (fError) throw fError;

        // 관련 요청 삭제
        const { error: rError } = await supabase
          .from('friend_requests')
          .delete()
          .or(`and(sender_id.eq.${user.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${user.id})`);

        if (rError) throw rError;

        return { success: true, message: '친구 관계를 수동으로 삭제했습니다.' };
      }

      if (error) throw error;
      return data as { success: boolean; message: string };
    } catch (err: any) {
      console.error('Remove friend failure:', err);
      throw err;
    }
  },

  // 7. 현재 사용자의 모든 친구 관계 조회
  async getFriendships(): Promise<any[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('friendships')
      .select('*')
      .or(`user_a_id.eq.${user.id},user_b_id.eq.${user.id}`);

    if (error) throw error;
    return data;
  },

  // 8. 현재 사용자의 친구 프로필 목록 조회
  async getFriends(): Promise<UserProfile[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('friendships')
      .select(`
        user_a:public_profiles!user_a_id(*),
        user_b:public_profiles!user_b_id(*)
      `)
      .or(`user_a_id.eq.${user.id},user_b_id.eq.${user.id}`);

    if (error) throw error;

    // 내가 아닌 상대방의 프로필만 추출 (null 체크 추가)
    const friends = (data || []).map((f: any) => {
      const otherProfile = f.user_a?.id === user.id ? f.user_b : f.user_a;
      if (!otherProfile) return null;
      
      return {
        ...otherProfile,
        name: otherProfile.nickname || otherProfile.name
      };
    }).filter(profile => profile !== null);

    return friends as UserProfile[];
  }
};
