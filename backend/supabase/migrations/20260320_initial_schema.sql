-- 1. Profiles Table (Linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    student_id TEXT UNIQUE NOT NULL,
    department TEXT NOT NULL,
    nationality TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('korean', 'international', 'admin')),
    languages TEXT[] DEFAULT '{}',
    interests TEXT[] DEFAULT '{}',
    bio TEXT,
    profile_image_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 2. Public Profiles View (Excludes sensitive info)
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

-- 3. Friend Requests Table
CREATE TABLE IF NOT EXISTS public.friend_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    
    -- Constraint: Cannot send request to self
    CONSTRAINT cannot_request_self CHECK (sender_id <> receiver_id),
    -- Constraint: Only one pending/accepted request between two users in a specific direction
    UNIQUE (sender_id, receiver_id)
);

-- 4. Friendships Table (Sorted ID rule to prevent duplicates)
CREATE TABLE IF NOT EXISTS public.friendships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_a_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    user_b_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    
    -- Constraint: user_a_id must be less than user_b_id (Sorting Rule)
    CONSTRAINT user_a_less_than_b CHECK (user_a_id < user_b_id),
    -- Constraint: Unique pair
    UNIQUE (user_a_id, user_b_id)
);

-- 5. Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_profiles_name ON public.profiles(name);
CREATE INDEX IF NOT EXISTS idx_profiles_nationality ON public.profiles(nationality);
CREATE INDEX IF NOT EXISTS idx_friend_requests_receiver ON public.friend_requests(receiver_id) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_friendships_user_a ON public.friendships(user_a_id);
CREATE INDEX IF NOT EXISTS idx_friendships_user_b ON public.friendships(user_b_id);

-- 6. Updated_at Trigger for Profiles
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- 7. Sync Profile from auth.users on Signup (Trigger)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (
        id, 
        email, 
        name, 
        student_id, 
        department, 
        nationality, 
        role
    )
    VALUES (
        NEW.id, 
        NEW.email, 
        COALESCE(NEW.raw_user_meta_data->>'name', 'Unknown'),
        COALESCE(NEW.raw_user_meta_data->>'student_id', 'N/A'),
        COALESCE(NEW.raw_user_meta_data->>'department', 'N/A'),
        COALESCE(NEW.raw_user_meta_data->>'nationality', 'N/A'),
        COALESCE(NEW.raw_user_meta_data->>'role', 'korean')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
