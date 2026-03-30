export type NotificationType = 'club_join_request' | 'club_join_approved' | 'club_join_rejected' | 'system';

export interface AppNotification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  content: string;
  related_club_id?: string;
  related_request_id?: string;
  is_read: boolean;
  created_at: string;
}
