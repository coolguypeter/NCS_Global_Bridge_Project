-- Migration: Add Read Status Tracking
-- Description: Adds last_read_at to chat_participants and updates RLS for better unread counts.
-- Target: Chat UX Improvements

-- 1. Add last_read_at to chat_participants
ALTER TABLE public.chat_participants 
ADD COLUMN IF NOT EXISTS last_read_at TIMESTAMPTZ DEFAULT NOW() NOT NULL;

-- 2. Update RLS for chat_participants to avoid recursion and allow seeing others in same room
-- Drop old policy if exists
DROP POLICY IF EXISTS "Users can view participants of own rooms" ON public.chat_participants;

CREATE POLICY "Users can view participants of own rooms"
ON public.chat_participants FOR SELECT
USING (
    room_id IN (
        SELECT room_id FROM public.chat_participants WHERE user_id = auth.uid()
    )
);

-- 3. Policy for updating own last_read_at
CREATE POLICY "Users can update own last_read_at"
ON public.chat_participants FOR UPDATE
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- 4. Enable Realtime for messages and chat_participants (for read status)
-- Note: This requires superuser or specific setup in Supabase dashboard, 
-- but we define the intentions here.
ALTER TABLE public.messages REPLICA IDENTITY FULL;
ALTER TABLE public.chat_participants REPLICA IDENTITY FULL;
