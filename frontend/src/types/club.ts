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

export type ClubJoinRequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface ClubJoinRequest {
  id: string;
  club_id: string;
  user_id: string;
  status: ClubJoinRequestStatus;
  created_at?: string;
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
  my_request_status?: ClubJoinRequestStatus | null;
  
  // Joins
  owner?: {
    id?: string;
    name: string;
    student_id?: string;
    department: string;
    profile_image_url?: string | null;
  };
  members?: ClubMember[];
  join_requests?: ClubJoinRequest[];
}

export interface ClubCreateInput {
  name: string;
  description: string;
  category: ClubCategory;
  language: string;
  max_members: number;
}
