-- Migration: Add accept_friend_request RPC (Finalized Version)
-- Description: Provides a secure and atomic way to accept friend requests.
-- Target: 1st MVP Social Features Core

-- 1. accept_friend_request RPC 함수 생성
CREATE OR REPLACE FUNCTION public.accept_friend_request(p_request_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER 
SET search_path = public, pg_temp -- 보안을 위해 search_path 엄격히 제한
AS $$
DECLARE
    v_request RECORD;
    v_user_a UUID;
    v_user_b UUID;
    v_friendship_id UUID;
    v_friendship_created BOOLEAN := FALSE;
    v_current_user UUID := auth.uid();
BEGIN
    -- 1. 인증 확인
    IF v_current_user IS NULL THEN
        RETURN jsonb_build_object('success', FALSE, 'message', 'Not authenticated');
    END IF;

    -- 2. 친구 요청 조회 및 잠금 (Race condition 방지)
    SELECT * INTO v_request 
    FROM public.friend_requests 
    WHERE id = p_request_id 
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', FALSE, 'message', 'Friend request not found');
    END IF;

    -- 3. 권한 및 유효성 검증
    -- 수신자 본인 여부 확인
    IF v_request.receiver_id <> v_current_user THEN
        RETURN jsonb_build_object('success', FALSE, 'message', 'Only the receiver can accept this request');
    END IF;

    -- 상태 확인
    IF v_request.status <> 'pending' THEN
        RETURN jsonb_build_object('success', FALSE, 'message', 'Request is already processed or not pending');
    END IF;

    -- 셀프 요청 방어 (데이터 무결성)
    IF v_request.sender_id = v_request.receiver_id THEN
        RETURN jsonb_build_object('success', FALSE, 'message', 'Cannot accept a self-request');
    END IF;

    -- 4. 친구 요청 상태 업데이트
    UPDATE public.friend_requests 
    SET status = 'accepted'
    WHERE id = p_request_id;

    -- 5. friendships 정렬 규칙 적용 (user_a_id < user_b_id)
    IF v_request.sender_id < v_request.receiver_id THEN
        v_user_a := v_request.sender_id;
        v_user_b := v_request.receiver_id;
    ELSE
        v_user_a := v_request.receiver_id;
        v_user_b := v_request.sender_id;
    END IF;

    -- 6. friendships 생성 (중복 시 생성일 보존을 위해 DO NOTHING)
    INSERT INTO public.friendships (user_a_id, user_b_id)
    VALUES (v_user_a, v_user_b)
    ON CONFLICT (user_a_id, user_b_id) DO NOTHING
    RETURNING id INTO v_friendship_id;

    -- 7. 결과 식별 (새로 생성됨 vs 이미 존재함)
    IF v_friendship_id IS NULL THEN
        -- 이미 존재할 경우 기존 ID 조회
        SELECT id INTO v_friendship_id 
        FROM public.friendships 
        WHERE user_a_id = v_user_a AND user_b_id = v_user_b;
        v_friendship_created := FALSE;
    ELSE
        v_friendship_created := TRUE;
    END IF;

    -- 8. 최종 결과 반환
    RETURN jsonb_build_object(
        'success', TRUE, 
        'message', 'Friend request accepted successfully',
        'request_id', p_request_id,
        'friendship_id', v_friendship_id,
        'friendship_created', v_friendship_created
    );

    -- 예상치 못한 시스템 에러는 그대로 발생하도록 둠 (Broad exception swallowing 제거)
END;
$$;

-- 2. 권한 설정
REVOKE EXECUTE ON FUNCTION public.accept_friend_request(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_friend_request(UUID) TO authenticated;

COMMENT ON FUNCTION public.accept_friend_request IS 'Atomically accepts a friend request, updates status, and ensures friendship record existence.';
