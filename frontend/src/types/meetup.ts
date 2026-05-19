export type MeetupPurpose = '밥약' | '카페' | '회화 연습' | '산책' | '문화 교류' | '스터디';

export interface Meetup {
  id: string;
  host_id: string;
  title: string;
  purpose: MeetupPurpose;
  language: string;
  meeting_at: string; // ISO String (timestamptz)
  status?: string | null;
  location: string;
  max_members: number;
  description: string;
  created_at: string;
  chat_room_id?: string;
  
  // Joins (from public_profiles and meetup_members)
  host?: {
    id: string;
    nickname: string;
    department: string;
    profile_image_url?: string | null;
  };
  participants?: {
    user_id: string;
  }[];
}

export interface MeetupCreateInput {
  title: string;
  purpose: MeetupPurpose;
  language: string;
  meeting_at: string;
  location: string;
  max_members: number;
  description: string;
}

export interface MeetupFilters {
  purpose: MeetupPurpose | '전체';
  language: string;
  date: string;
}
