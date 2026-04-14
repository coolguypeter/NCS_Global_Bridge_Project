import { supabase } from '../lib/supabase';
import type { UserProfile } from '../types/user';

export const profileService = {
  // 프로필 조회
  async getProfile(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;
    return data as UserProfile;
  },

  // 프로필 업데이트 (RPC 사용으로 403 방지)
  async updateProfile(_userId: string, updates: Partial<UserProfile>) {
    const { error } = await supabase.rpc('update_my_profile', {
      p_name: updates.name,
      p_student_id: updates.student_id,
      p_department: updates.department,
      p_nationality: updates.nationality,
      p_role: updates.role,
      p_languages: updates.languages,
      p_interests: updates.interests,
      p_bio: updates.bio,
      p_profile_image_url: updates.profile_image_url
    });

    if (error) {
      console.error('RPC Update Error:', error.message);
      throw new Error(error.message);
    }
    
    return true;
  },

  // 프로필 이미지 업로드
  async uploadProfileImage(file: File, userId: string): Promise<string> {
    const fileExt = file.name.split('.').pop()?.toLowerCase();
    const allowedExts = ['png', 'jpg', 'jpeg', 'webp'];
    
    if (!fileExt || !allowedExts.includes(fileExt)) {
      throw new Error('허용되지 않는 파일 형식입니다. (png, jpg, jpeg, webp만 가능)');
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error('파일 크기는 5MB 이하여야 합니다.');
    }

    const timestamp = Date.now();
    const fileName = `${timestamp}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `${userId}/${fileName}`;

    // 1. Storage 업로드
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    // 2. URL 가져오기
    const { data } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath);

    const finalUrl = `${data.publicUrl}?t=${timestamp}`;

    // 3. RPC를 통해 이미지 URL 업데이트
    await this.updateProfile(userId, { profile_image_url: finalUrl });

    return finalUrl;
  },

  // 회원 탈퇴 (Account Deletion)
  async deleteAccount() {
    const { error } = await supabase.rpc('delete_user_account');
    if (error) throw error;
    
    // 로그아웃 처리
    await supabase.auth.signOut();
    return true;
  }
};
