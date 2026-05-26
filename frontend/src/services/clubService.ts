import { supabase } from '../lib/supabase';
import type { Club, ClubCreateInput } from '../types/club';
import { getCurrentSessionUser } from './authSession';

export const clubService = {
  // 소모임 목록 조회
  async getClubs(filters?: { category?: string; language?: string; status?: string }) {
    const user = await getCurrentSessionUser();
    
    let query = supabase
      .from('clubs')
      .select(`
        *,
        members:club_members(user_id, role)
      `)
      .order('created_at', { ascending: false });

    if (filters?.category && filters.category !== '전체') query = query.eq('category', filters.category);
    if (filters?.status && filters.status !== '전체') query = query.eq('status', filters.status);
    if (filters?.language) query = query.ilike('language', `%${filters.language}%`);

    const { data: clubs, error } = await query;
    if (error) throw error;
    if (!clubs || clubs.length === 0) return [];

    const ownerIds = Array.from(new Set(clubs.map(c => c.owner_id)));
    const clubIds = clubs.map(c => c.id);
    const [profilesRes, myRequestsRes] = await Promise.all([
      supabase
        .from('public_profiles')
        .select('id, nickname, department, profile_image_url')
        .in('id', ownerIds),
      user
        ? supabase
            .from('club_join_requests')
            .select('club_id, status')
            .eq('user_id', user.id)
            .in('club_id', clubIds)
        : Promise.resolve({ data: [] })
    ]);

    const profiles = profilesRes.data || [];
    const myRequests = myRequestsRes.data || [];

    return clubs.map(club => {
      const myReq = myRequests.find((request: any) => request.club_id === club.id);
      const profile = profiles?.find(p => p.id === club.owner_id);
      return {
        ...club,
        my_request_status: myReq?.status || null,
        owner: profile ? {
          id: profile.id,
          name: profile.nickname,
          department: profile.department,
          profile_image_url: profile.profile_image_url
        } : { name: '익명 사용자' }
      };
    }) as Club[];
  },

  // 상세 조회 (가입 요청 목록 포함)
  async getClubById(id: string) {
    const user = await getCurrentSessionUser();
    
    const { data: club, error } = await supabase
      .from('clubs')
      .select('*, members:club_members(user_id, role, joined_at), join_requests:club_join_requests(*)')
      .eq('id', id)
      .single();

    if (error) throw error;

    // 필요 프로필 ID 추출 (방장 + 멤버 + 요청자)
    const memberIds = club.members?.map((m: any) => m.user_id) || [];
    const requesterIds = (club.join_requests as any[])?.filter(r => r.status === 'pending').map(r => r.user_id) || [];
    const allProfileIds = Array.from(new Set([club.owner_id, ...memberIds, ...requesterIds]));

    const { data: profiles } = await supabase
      .from('public_profiles')
      .select('id, nickname, department, profile_image_url')
      .in('id', allProfileIds);

    const mappedProfiles = profiles?.map(p => ({
      id: p.id,
      name: p.nickname,
      department: p.department,
      profile_image_url: p.profile_image_url
    })) || [];

    const mappedMembers = club.members?.map((m: any) => ({
      ...m,
      profile: mappedProfiles.find(p => p.id === m.user_id)
    }));

    const mappedRequests = (club.join_requests as any[])
      ?.filter(r => r.status === 'pending')
      .map(r => ({
        ...r,
        profile: mappedProfiles.find(p => p.id === r.user_id)
      }));

    const myReq = (club.join_requests as any[])?.find(r => r.user_id === user?.id);

    return {
      ...club,
      my_request_status: myReq?.status || null,
      owner: mappedProfiles.find(p => p.id === club.owner_id) || { name: '익명 사용자' },
      members: mappedMembers,
      join_requests: mappedRequests
    } as Club;
  },

  // 가입 요청 보내기 (승인제 적용)
  async requestJoinClub(clubId: string) {
    const { error } = await supabase.rpc('request_join_club', { p_club_id: clubId });
    if (error) throw error;
  },

  // 요청 승인
  async approveJoinRequest(requestId: string) {
    const { error } = await supabase.rpc('approve_club_join_request', { p_request_id: requestId });
    if (error) throw error;
  },

  // 요청 거절
  async rejectJoinRequest(requestId: string) {
    const { error } = await supabase.rpc('reject_club_join_request', { p_request_id: requestId });
    if (error) throw error;
  },

  // 요청 취소
  async cancelJoinRequest(clubId: string) {
    const user = await getCurrentSessionUser();
    const { error } = await supabase
      .from('club_join_requests')
      .delete()
      .match({ club_id: clubId, user_id: user?.id, status: 'pending' });
    if (error) throw error;
  },

  async createClub(input: ClubCreateInput) {
    const { data, error } = await supabase.rpc('create_club_with_chat', {
      p_name: input.name,
      p_description: input.description,
      p_category: input.category,
      p_language: input.language,
      p_max_members: input.max_members
    });
    if (error) throw error;
    return data;
  },

  async leaveClub(clubId: string) {
    const { error } = await supabase.rpc('leave_club_with_chat', { p_club_id: clubId });
    if (error) throw error;
  },

  async kickMember(clubId: string, targetUserId: string) {
    const { error } = await supabase.rpc('kick_club_member', { p_club_id: clubId, p_target_user_id: targetUserId });
    if (error) throw error;
  },

  async deleteClub(clubId: string) {
    const { error } = await supabase.from('clubs').delete().eq('id', clubId);
    if (error) throw error;
  }
};
