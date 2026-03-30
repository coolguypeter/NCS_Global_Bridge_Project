import { supabase } from '../lib/supabase';
import type { Meetup, MeetupCreateInput } from '../types/meetup';

export const meetupService = {
  // 모임 목록 조회 (참여자 및 호스트 정보 포함 - 분리 쿼리로 400 에러 방지)
  async getMeetups(filters?: { purpose?: string; language?: string }) {
    // 1. 기본 모임 정보 및 참여자 ID 목록 조회
    let query = supabase
      .from('meetups')
      .select(`
        *,
        participants:meetup_members(user_id)
      `)
      .order('meeting_at', { ascending: true });

    if (filters?.purpose && filters.purpose !== '전체') {
      query = query.eq('purpose', filters.purpose);
    }
    
    if (filters?.language) {
      query = query.ilike('language', `%${filters.language}%`);
    }

    const { data: meetups, error: meetupError } = await query;
    if (meetupError) throw meetupError;
    if (!meetups || meetups.length === 0) return [];

    // 2. 호스트 프로필 정보 조회 (public_profiles 사용)
    const hostIds = Array.from(new Set(meetups.map(m => m.host_id)));
    const { data: publicProfiles, error: profileError } = await supabase
      .from('public_profiles')
      .select('id, nickname, department, profile_image_url')
      .in('id', hostIds);

    if (profileError) {
      console.warn('Failed to fetch host profiles from public_profiles:', profileError.message);
      return meetups.map(meetup => ({
        ...meetup,
        host: undefined
      })) as Meetup[];
    }

    // 3. 데이터 결합
    return meetups.map(meetup => ({
      ...meetup,
      host: publicProfiles?.find(p => p.id === meetup.host_id)
    })) as Meetup[];
  },

  // 모임 상세 조회 (단건)
  async getMeetupById(id: string) {
    const { data: meetup, error: meetupError } = await supabase
      .from('meetups')
      .select(`
        *,
        participants:meetup_members(user_id)
      `)
      .eq('id', id)
      .single();

    if (meetupError) throw meetupError;
    if (!meetup) return null;

    const { data: profile } = await supabase
      .from('public_profiles')
      .select('id, nickname, department, profile_image_url')
      .eq('id', meetup.host_id)
      .single();

    return {
      ...meetup,
      host: profile
    } as Meetup;
  },

  // 모임 생성 (RPC 사용: 채팅방 동시 생성)
  async createMeetup(input: MeetupCreateInput) {
    const { data, error } = await supabase.rpc('create_meetup_with_chat', {
      p_title: input.title,
      p_purpose: input.purpose,
      p_language: input.language,
      p_meeting_at: input.meeting_at,
      p_location: input.location,
      p_max_members: input.max_members,
      p_description: input.description
    });

    if (error) throw error;
    return data;
  },

  // 참여하기 (RPC 사용: 채팅방 동시 참여)
  async joinMeetup(meetupId: string) {
    const { error } = await supabase.rpc('join_meetup_with_chat', {
      p_meetup_id: meetupId
    });

    if (error) {
      if (error.message.includes('Already a member')) throw new Error('이미 참여 중인 모임입니다.');
      if (error.message.includes('full')) throw new Error('정원이 찼습니다.');
      throw error;
    }
  },

  // 참여 취소 (RPC 사용: 채팅방 동시 탈퇴)
  async leaveMeetup(meetupId: string) {
    const { error } = await supabase.rpc('leave_meetup_with_chat', {
      p_meetup_id: meetupId
    });

    if (error) throw error;
  },

  // 모임 삭제 (호스트 전용)
  async deleteMeetup(meetupId: string) {
    const { error } = await supabase
      .from('meetups')
      .delete()
      .eq('id', meetupId);

    if (error) throw error;
  }
};
