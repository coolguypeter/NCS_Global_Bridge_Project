-- Migration: Add remove_friend RPC
-- Description: Securely removes a friendship and cleans up requests to allow re-requesting.
-- Target: 1st MVP Social Stability

CREATE OR REPLACE FUNCTION public.remove_friend(p_other_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_current_user UUID := auth.uid();
    v_deleted_friendships INTEGER;
    v_deleted_requests INTEGER;
BEGIN
    -- 1. 인증 확인
    IF v_current_user IS NULL THEN
        RETURN jsonb_build_object('success', FALSE, 'message', 'Not authenticated');
    END IF;

    -- 2. 친구 관계 삭제 (양방향 체크)
    DELETE FROM public.friendships
    WHERE (user_a_id = v_current_user AND user_b_id = p_other_user_id)
       OR (user_a_id = p_other_user_id AND user_b_id = v_current_user);
    
    GET DIAGNOSTICS v_deleted_friendships = ROW_COUNT;

    -- 3. 친구 요청 이력 삭제 (재요청을 위해 완전 삭제)
    DELETE FROM public.friend_requests
    WHERE (sender_id = v_current_user AND receiver_id = p_other_user_id)
       OR (sender_id = p_other_user_id AND receiver_id = v_current_user);

    GET DIAGNOSTICS v_deleted_requests = ROW_COUNT;

    -- 4. 결과 반환
    IF v_deleted_friendships > 0 OR v_deleted_requests > 0 THEN
        RETURN jsonb_build_object(
            'success', TRUE, 
            'message', 'Friendship and request history removed successfully.',
            'deleted_friendships', v_deleted_friendships,
            'deleted_requests', v_deleted_requests
        );
    ELSE
        RETURN jsonb_build_object('success', FALSE, 'message', 'No active friendship or request found.');
    END IF;

END;
$$;

-- 권한 설정
REVOKE EXECUTE ON FUNCTION public.remove_friend(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.remove_friend(UUID) TO authenticated;

COMMENT ON FUNCTION public.remove_friend IS 'Atomically removes friendship and all associated requests to enable a clean slate for future interactions.';
