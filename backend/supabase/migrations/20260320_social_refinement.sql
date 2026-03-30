-- Migration: Social Features Refinement
-- Description: Adds DELETE policies for friendships and friend_requests to support unfriending and re-requesting.
-- Target: 1st MVP Social Features Extension

-- 1. Add DELETE policy for friendships
-- Users can delete their own friendships (unfriend)
CREATE POLICY "Users can delete own friendships" 
ON public.friendships FOR DELETE 
USING (auth.uid() = user_a_id OR auth.uid() = user_b_id);

-- 2. Add DELETE policy for friend_requests
-- Users can delete requests they sent or received (cleanup/re-request support)
CREATE POLICY "Users can delete own friend requests" 
ON public.friend_requests FOR DELETE 
USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- 3. Grant DELETE permissions to authenticated users
GRANT DELETE ON public.friendships TO authenticated;
GRANT DELETE ON public.friend_requests TO authenticated;

-- 4. Drop the rigid UNIQUE constraint on friend_requests to allow re-requesting
-- First, find the constraint name (usually friend_requests_sender_id_receiver_id_key)
DO $$
DECLARE
    constraint_name TEXT;
BEGIN
    SELECT conname INTO constraint_name
    FROM pg_constraint
    WHERE conrelid = 'public.friend_requests'::regclass AND contype = 'u';
    
    IF constraint_name IS NOT NULL THEN
        EXECUTE 'ALTER TABLE public.friend_requests DROP CONSTRAINT ' || constraint_name;
    END IF;
END $$;

-- 5. Add a more flexible UNIQUE index for friend_requests
-- This prevents multiple PENDING or ACCEPTED requests, but allows new ones if the old ones were REJECTED or CANCELLED
-- Or more simply, just prevent multiple PENDING requests (already handled by idx_friend_requests_bidirectional_pending)
-- To allow re-requesting after unfriend, we just need to make sure we don't have a hard unique on the whole table.
-- We already have idx_friend_requests_bidirectional_pending for 'pending' status.
-- Let's add a unique index for (sender_id, receiver_id) WHERE status = 'accepted' to prevent duplicate active relations in that table too.
CREATE UNIQUE INDEX IF NOT EXISTS idx_friend_requests_accepted_unique 
ON public.friend_requests (sender_id, receiver_id) 
WHERE status = 'accepted';

COMMENT ON POLICY "Users can delete own friendships" ON public.friendships IS 'Allows users to unfriend by deleting the friendship record.';
COMMENT ON POLICY "Users can delete own friend requests" ON public.friend_requests IS 'Allows users to remove request history, enabling re-requests.';
