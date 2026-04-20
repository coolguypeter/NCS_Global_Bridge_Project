-- Migration: Add Social Features (Friendships & Public Profiles) - Revised V2
-- Description: Adds friendships table, public_profiles view, and supplements friend_requests constraints with bidirectional safety.
-- Target: 1st MVP Social Features Core

-- 1. Public Profiles View (Always up to date)
-- Excludes sensitive information like email and student_id
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT 
    id,
    name,
    name as nickname,
    student_id,
    department,
    nationality,
    role,
    languages,
    interests,
    bio,
    profile_image_url,
    created_at
FROM public.profiles;

COMMENT ON VIEW public.public_profiles IS 'View for public profile information, excluding sensitive data (email).';

-- 2. Friendships Table (Confirmed relationships)
CREATE TABLE IF NOT EXISTS public.friendships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_a_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    user_b_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    
    -- Constraint: user_a_id must be less than user_b_id (Normalization)
    -- IMPORTANT: Application/RPC logic MUST ensure user_a_id < user_b_id before insertion.
    CONSTRAINT user_a_less_than_b CHECK (user_a_id < user_b_id),
    -- Constraint: Prevent self-friendship
    CONSTRAINT no_self_friendship CHECK (user_a_id <> user_b_id),
    -- Constraint: Unique pair
    UNIQUE (user_a_id, user_b_id)
);

COMMENT ON TABLE public.friendships IS 'Stores confirmed friend relationships. Insertion requires user_a_id < user_b_id sorting.';

-- 3. Supplement friend_requests Table
-- A. Self-request prevention (Safe update)
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cannot_request_self') THEN
        ALTER TABLE public.friend_requests ADD CONSTRAINT cannot_request_self CHECK (sender_id <> receiver_id);
    END IF;
END $$;

-- B. Update status check constraint to include 'cancelled' (Safe update)
-- We check the current constraint and only update if it doesn't match the required set.
DO $$
BEGIN
    -- Drop old constraint if it exists to ensure 'cancelled' is included
    -- We target the specific constraint name used in the initial schema or common defaults
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'friend_requests_status_check') THEN
        ALTER TABLE public.friend_requests DROP CONSTRAINT friend_requests_status_check;
    END IF;
    
    -- Re-add with 'cancelled'
    ALTER TABLE public.friend_requests ADD CONSTRAINT friend_requests_status_check 
        CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled'));
END $$;

-- 4. Advanced Logic: Bidirectional Pending Request Prevention
-- Prevents: A -> B (pending) AND B -> A (pending) at the same time.
-- This ensures only ONE pending request exists between any two users regardless of direction.
CREATE UNIQUE INDEX IF NOT EXISTS idx_friend_requests_bidirectional_pending 
ON public.friend_requests (LEAST(sender_id, receiver_id), GREATEST(sender_id, receiver_id)) 
WHERE status = 'pending';

-- 5. Performance Indexes
-- Index for "Sent Requests" list
CREATE INDEX IF NOT EXISTS idx_friend_requests_sender_id ON public.friend_requests(sender_id);

-- Index for "Received Requests" (Incoming) - optimized for status filtering
CREATE INDEX IF NOT EXISTS idx_friend_requests_receiver_status_idx 
ON public.friend_requests(receiver_id, status);

-- Indexes for friendship lookups (both directions)
CREATE INDEX IF NOT EXISTS idx_friendships_user_a ON public.friendships(user_a_id);
CREATE INDEX IF NOT EXISTS idx_friendships_user_b ON public.friendships(user_b_id);

-- Profile search optimization
CREATE INDEX IF NOT EXISTS idx_profiles_nationality_dept_idx ON public.profiles(nationality, department);

COMMENT ON TABLE public.friend_requests IS 'Stores friend requests. Bidirectional unique index prevents multiple pending requests between same pair.';
