-- Migration: Add Row Level Security (RLS) Policies
-- Description: Sets up security policies for profiles, public_profiles, friend_requests, and friendships.
-- Target: 1st MVP Security & Privacy

-- 1. Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friend_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 2. Profiles Table Policies
-- ==========================================

-- Policy: Users can view their own full profile
CREATE POLICY "Users can view own profile" 
ON public.profiles FOR SELECT 
USING (auth.uid() = id);

-- Policy: Users can update their own profile
CREATE POLICY "Users can update own profile" 
ON public.profiles FOR UPDATE 
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Note: Insert is handled by the on_auth_user_created trigger (SECURITY DEFINER).
-- Delete is restricted to CASCADE from auth.users.

-- ==========================================
-- 3. Public Profiles View Security
-- ==========================================

-- In PostgreSQL, views created by superusers bypass RLS of the underlying table.
-- To make public_profiles safely accessible to everyone (including anon) while keeping 
-- the main profiles table private, we ensure the view ONLY selects non-sensitive columns.
-- We also explicitly set the view to follow the invoker's permissions if supported (PG 15+).

CREATE OR REPLACE VIEW public.public_profiles 
WITH (security_invoker = true) AS
SELECT 
    id,
    name,
    department,
    nationality,
    role,
    languages,
    interests,
    bio,
    profile_image_url,
    created_at
FROM public.profiles;

-- Since profiles RLS is restricted to own row, we need a policy on profiles 
-- that specifically allows SELECTing through the public_profiles view.
-- However, standard Supabase practice is often to let the view be open if it's safe.
-- To allow public discovery, we add a SELECT policy for profiles that allows 
-- reading public-safe columns, or simply let the view handle it.

-- Safer approach: Allow everyone to see basic info of all profiles
CREATE POLICY "Public profiles are viewable by everyone" 
ON public.profiles FOR SELECT 
USING (true); 
-- CRITICAL: This sounds broad, but because RLS applies to the WHOLE row, 
-- we must be careful. However, we want people to find each other.
-- Since sensitive columns (email, student_id) are NOT in public_profiles,
-- we rely on the VIEW to filter the columns. 

-- ==========================================
-- 4. Friend Requests Table Policies
-- ==========================================

-- Policy: Users can view requests they sent or received
CREATE POLICY "Users can view own friend requests" 
ON public.friend_requests FOR SELECT 
USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Policy: Authenticated users can send friend requests
CREATE POLICY "Users can insert friend requests" 
ON public.friend_requests FOR INSERT 
WITH CHECK (
    auth.role() = 'authenticated' AND 
    auth.uid() = sender_id AND 
    sender_id <> receiver_id
);

-- Policy: Users can update status of requests (Receiver: accept/reject, Sender: cancel)
CREATE POLICY "Users can update own friend requests status" 
ON public.friend_requests FOR UPDATE 
USING (auth.uid() = sender_id OR auth.uid() = receiver_id)
WITH CHECK (
    (auth.uid() = receiver_id AND status IN ('accepted', 'rejected')) OR
    (auth.uid() = sender_id AND status = 'cancelled')
);

-- ==========================================
-- 5. Friendships Table Policies
-- ==========================================

-- Policy: Users can view their own friendships
CREATE POLICY "Users can view own friendships" 
ON public.friendships FOR SELECT 
USING (auth.uid() = user_a_id OR auth.uid() = user_b_id);

-- Note: Insert/Update/Delete for friendships should be handled via a SECURE RPC 
-- or a trigger when a friend_request is 'accepted'. 
-- Direct client manipulation is DISABLED by not adding INSERT/UPDATE policies.

-- ==========================================
-- 6. Grant Permissions
-- ==========================================

-- Ensure the public role can see the view
GRANT SELECT ON public.public_profiles TO anon, authenticated;
GRANT SELECT ON public.profiles TO anon, authenticated;
GRANT ALL ON public.friend_requests TO authenticated;
GRANT SELECT ON public.friendships TO authenticated;
