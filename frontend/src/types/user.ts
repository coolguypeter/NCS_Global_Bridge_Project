export interface UserProfile {
  id: string;
  email?: string;
  name: string;
  student_id?: string;
  department: string;
  nationality: string;
  role: 'korean' | 'international' | 'admin';
  languages: string[];
  interests: string[];
  bio: string | null;
  profile_image_url: string | null;
  created_at?: string;
  updated_at?: string;
}
