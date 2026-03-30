-- Migration: Add Chat Features
-- Description: Sets up tables for chat rooms, participants, and messages with RLS.
-- Target: 1st MVP Chat MVP

-- 1. Chat Rooms Table
CREATE TABLE IF NOT EXISTS public.chat_rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 2. Chat Participants Table
CREATE TABLE IF NOT EXISTS public.chat_participants (
    room_id UUID NOT NULL REFERENCES public.chat_rooms(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    PRIMARY KEY (room_id, user_id)
);

-- 3. Messages Table
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES public.chat_rooms(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 4. Enable RLS
ALTER TABLE public.chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies

-- Chat Rooms: Users can see rooms they are participating in
CREATE POLICY "Users can view own chat rooms"
ON public.chat_rooms FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.chat_participants
        WHERE room_id = public.chat_rooms.id AND user_id = auth.uid()
    )
);

-- Chat Participants: Users can see participants of rooms they are in
CREATE POLICY "Users can view participants of own rooms"
ON public.chat_participants FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.chat_participants AS me
        WHERE me.room_id = public.chat_participants.room_id AND me.user_id = auth.uid()
    )
);

-- Messages: Users can see messages in rooms they are in
CREATE POLICY "Users can view messages in own rooms"
ON public.messages FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.chat_participants
        WHERE room_id = public.messages.room_id AND user_id = auth.uid()
    )
);

-- Messages: Users can send messages to rooms they are in
CREATE POLICY "Users can insert messages in own rooms"
ON public.messages FOR INSERT
WITH CHECK (
    sender_id = auth.uid() AND
    EXISTS (
        SELECT 1 FROM public.chat_participants
        WHERE room_id = public.messages.room_id AND user_id = auth.uid()
    )
);

-- 6. RPC: Get or Create 1:1 Chat Room
CREATE OR REPLACE FUNCTION public.get_or_create_1to1_chat_room(p_other_user_id UUID)
RETURNS UUID AS $$
DECLARE
    v_room_id UUID;
    v_my_id UUID := auth.uid();
BEGIN
    -- Check if authenticated
    IF v_my_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- Check if they are friends
    IF NOT EXISTS (
        SELECT 1 FROM public.friendships
        WHERE (user_a_id = v_my_id AND user_b_id = p_other_user_id)
           OR (user_a_id = p_other_user_id AND user_b_id = v_my_id)
    ) THEN
        RAISE EXCEPTION 'Users are not friends';
    END IF;

    -- Look for an existing 1:1 room
    -- A 1:1 room has exactly these two participants
    SELECT p1.room_id INTO v_room_id
    FROM public.chat_participants p1
    JOIN public.chat_participants p2 ON p1.room_id = p2.room_id
    WHERE p1.user_id = v_my_id 
      AND p2.user_id = p_other_user_id
      AND (SELECT count(*) FROM public.chat_participants WHERE room_id = p1.room_id) = 2
    LIMIT 1;

    -- If no room found, create one
    IF v_room_id IS NULL THEN
        INSERT INTO public.chat_rooms DEFAULT VALUES RETURNING id INTO v_room_id;
        
        INSERT INTO public.chat_participants (room_id, user_id)
        VALUES (v_room_id, v_my_id), (v_room_id, p_other_user_id);
    END IF;

    RETURN v_room_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Grant Permissions
GRANT SELECT ON public.chat_rooms TO authenticated;
GRANT SELECT ON public.chat_participants TO authenticated;
GRANT ALL ON public.messages TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_or_create_1to1_chat_room(UUID) TO authenticated;

-- 8. Indexes
CREATE INDEX IF NOT EXISTS idx_messages_room_id ON public.messages(room_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON public.messages(created_at);
CREATE INDEX IF NOT EXISTS idx_chat_participants_user_id ON public.chat_participants(user_id);
