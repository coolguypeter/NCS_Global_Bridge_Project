-- Migration: Meetup Chat Integration & Profile Detail Expansion
-- Description: Adds chat room connection to meetups and expands host profile info.

-- 1. Add type column to chat_rooms to distinguish between 1:1 and group (meetup)
ALTER TABLE public.chat_rooms ADD COLUMN IF NOT EXISTS type TEXT DEFAULT '1to1' CHECK (type IN ('1to1', 'meetup'));
ALTER TABLE public.chat_rooms ADD COLUMN IF NOT EXISTS title TEXT; -- For meetup chat room names

-- 2. Add chat_room_id to meetups
ALTER TABLE public.meetups ADD COLUMN IF NOT EXISTS chat_room_id UUID REFERENCES public.chat_rooms(id) ON DELETE SET NULL;

-- 3. Update RLS for chat_rooms (Meetup members should be able to see their meetup rooms)
-- The existing policy "Users can view own chat rooms" already uses chat_participants, so it should work 
-- as long as we add the users to chat_participants.

-- 4. RPC: Create Meetup with Chat Room
-- This ensures atomicity: Meetup created -> Chat Room created -> Host added to both
CREATE OR REPLACE FUNCTION public.create_meetup_with_chat(
    p_title TEXT,
    p_purpose TEXT,
    p_language TEXT,
    p_meeting_at TIMESTAMPTZ,
    p_location TEXT,
    p_max_members INTEGER,
    p_description TEXT
)
RETURNS UUID AS $$
DECLARE
    v_meetup_id UUID;
    v_chat_room_id UUID;
    v_user_id UUID := auth.uid();
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- 1. Create Chat Room for Meetup
    INSERT INTO public.chat_rooms (type, title)
    VALUES ('meetup', p_title)
    RETURNING id INTO v_chat_room_id;

    -- 2. Create Meetup linked to Chat Room
    INSERT INTO public.meetups (
        host_id, title, purpose, language, meeting_at, location, max_members, description, chat_room_id
    )
    VALUES (
        v_user_id, p_title, p_purpose, p_language, p_meeting_at, p_location, p_max_members, p_description, v_chat_room_id
    )
    RETURNING id INTO v_meetup_id;

    -- 3. Add Host to Meetup Members
    INSERT INTO public.meetup_members (meetup_id, user_id)
    VALUES (v_meetup_id, v_user_id);

    -- 4. Add Host to Chat Participants
    INSERT INTO public.chat_participants (room_id, user_id)
    VALUES (v_chat_room_id, v_user_id);

    RETURN v_meetup_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. RPC: Join Meetup with Chat Room
CREATE OR REPLACE FUNCTION public.join_meetup_with_chat(p_meetup_id UUID)
RETURNS VOID AS $$
DECLARE
    v_chat_room_id UUID;
    v_user_id UUID := auth.uid();
    v_max_members INTEGER;
    v_current_members INTEGER;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- Get meetup info
    SELECT chat_room_id, max_members INTO v_chat_room_id, v_max_members
    FROM public.meetups WHERE id = p_meetup_id;

    -- Check if already a member
    IF EXISTS (SELECT 1 FROM public.meetup_members WHERE meetup_id = p_meetup_id AND user_id = v_user_id) THEN
        RAISE EXCEPTION 'Already a member of this meetup';
    END IF;

    -- Check capacity
    SELECT count(*) INTO v_current_members FROM public.meetup_members WHERE meetup_id = p_meetup_id;
    IF v_current_members >= v_max_members THEN
        RAISE EXCEPTION 'Meetup is full';
    END IF;

    -- Join Meetup
    INSERT INTO public.meetup_members (meetup_id, user_id)
    VALUES (p_meetup_id, v_user_id);

    -- Join Chat Room if exists
    IF v_chat_room_id IS NOT NULL THEN
        INSERT INTO public.chat_participants (room_id, user_id)
        VALUES (v_chat_room_id, v_user_id);
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. RPC: Leave Meetup with Chat Room
CREATE OR REPLACE FUNCTION public.leave_meetup_with_chat(p_meetup_id UUID)
RETURNS VOID AS $$
DECLARE
    v_chat_room_id UUID;
    v_user_id UUID := auth.uid();
    v_meeting_at TIMESTAMPTZ;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- Get meetup info
    SELECT chat_room_id, meeting_at INTO v_chat_room_id, v_meeting_at
    FROM public.meetups WHERE id = p_meetup_id;

    -- Check if meeting already happened
    IF v_meeting_at < NOW() THEN
        RAISE EXCEPTION 'Cannot leave a meetup that has already started or ended';
    END IF;

    -- Cannot leave if host
    IF EXISTS (SELECT 1 FROM public.meetups WHERE id = p_meetup_id AND host_id = v_user_id) THEN
        RAISE EXCEPTION 'Host cannot leave the meetup. Delete it instead.';
    END IF;

    -- Leave Meetup
    DELETE FROM public.meetup_members WHERE meetup_id = p_meetup_id AND user_id = v_user_id;

    -- Leave Chat Room if exists
    IF v_chat_room_id IS NOT NULL THEN
        DELETE FROM public.chat_participants WHERE room_id = v_chat_room_id AND user_id = v_user_id;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.create_meetup_with_chat(TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT, INTEGER, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_meetup_with_chat(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.leave_meetup_with_chat(UUID) TO authenticated;
