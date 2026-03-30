export type ClubCategory = '언어교환' | '운동' | '스터디' | '맛집탐방' | '게임' | '문화교류';
export type ClubStatus = 'recruiting' | 'active' | 'closed';

export interface ClubMember {
  user_id: string;
  role: 'owner' | 'member';
  joined_at: string;
  profile?: {
    name: string;
    student_id?: string;
    department: string;
    profile_image_url?: string | null;
  };
}

export interface Club {
  id: string;
  owner_id: string;
  name: string;
  description: string;
  category: ClubCategory;
  language: string;
  max_members: number;
  status: ClubStatus;
  chat_room_id?: string;
  created_at: string;
  
  // Joins
  owner?: {
    name: string;
    student_id?: string;
    department: string;
    profile_image_url?: string | null;
  };
  members?: ClubMember[];
}

export interface ClubCreateInput {
  name: string;
  description: string;
  category: ClubCategory;
  language: string;
  max_members: number;
}
