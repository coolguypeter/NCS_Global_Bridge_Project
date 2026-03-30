export type FriendRequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled';

export interface FriendRequest {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: FriendRequestStatus;
  created_at: string;
  sender?: {
    id: string;
    name: string;
    department: string;
    nationality: string;
    profile_image_url?: string;
  };
  receiver?: {
    id: string;
    name: string;
    department: string;
    nationality: string;
    profile_image_url?: string;
  };
}

export interface AcceptFriendRequestResponse {
  success: boolean;
  message: string;
  request_id: string;
  friendship_id?: string;
  friendship_created?: boolean;
}
