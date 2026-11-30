-- Migration: e쿠폰 포인트 차감·환불을 포인트 내역(point_transactions)에 기록
-- Created: 2026-11-30
-- coupon_orders 변화에 트리거를 거는 대신 교환/환불 함수가 같은 트랜잭션에서 내역을 남깁니다. (여러 번 실행해도 안전)

CREATE OR REPLACE FUNCTION public.coupon_exchange_begin(
    p_user UUID,
    p_tr_id TEXT,
    p_goods_code TEXT,
    p_goods_name TEXT,
    p_brand_name TEXT,
    p_goods_image TEXT,
    p_points INT,
    p_cost INT,
    p_expires DATE,
    p_user_daily_limit INT,
    p_global_daily_limit INT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_points INT;
    v_user_today INT;
    v_all_today INT;
    v_day_start TIMESTAMPTZ := date_trunc('day', NOW() AT TIME ZONE 'Asia/Seoul') AT TIME ZONE 'Asia/Seoul';
BEGIN
    IF p_points IS NULL OR p_points <= 0 THEN
        RETURN jsonb_build_object('ok', false, 'reason', 'invalid');
    END IF;

    SELECT COALESCE(points, 0) INTO v_points FROM profiles WHERE id = p_user FOR UPDATE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('ok', false, 'reason', 'no_profile');
    END IF;
    IF v_points < p_points THEN
        RETURN jsonb_build_object('ok', false, 'reason', 'insufficient', 'balance', v_points);
    END IF;

    -- 전체 일일 한도 집계를 직렬화
    PERFORM pg_advisory_xact_lock(hashtext('sinsangpick_coupon_exchange'));

    SELECT
        COALESCE(SUM(points) FILTER (WHERE user_id = p_user), 0),
        COALESCE(SUM(points), 0)
    INTO v_user_today, v_all_today
    FROM coupon_orders
    WHERE created_at >= v_day_start
      AND status IN ('pending', 'issued', 'unknown');

    IF v_user_today + p_points > p_user_daily_limit THEN
        RETURN jsonb_build_object('ok', false, 'reason', 'user_limit', 'balance', v_points);
    END IF;
    IF v_all_today + p_points > p_global_daily_limit THEN
        RETURN jsonb_build_object('ok', false, 'reason', 'global_limit', 'balance', v_points);
    END IF;

    UPDATE profiles SET points = v_points - p_points, updated_at = NOW() WHERE id = p_user;

    INSERT INTO coupon_orders (tr_id, user_id, goods_code, goods_name, brand_name, goods_image, points, cost, expires_at)
    VALUES (p_tr_id, p_user, p_goods_code, p_goods_name, p_brand_name, p_goods_image, p_points, p_cost, p_expires);

    INSERT INTO point_transactions (id, user_id, type, amount, balance_after, reason)
    VALUES ('coupon_' || p_tr_id, p_user, 'use', -p_points, v_points - p_points, 'e쿠폰 교환: ' || p_goods_name);

    RETURN jsonb_build_object('ok', true, 'balance', v_points - p_points);
END;
$$;

CREATE OR REPLACE FUNCTION public.coupon_exchange_refund(p_tr_id TEXT, p_error TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_order coupon_orders%ROWTYPE;
    v_balance INT;
BEGIN
    SELECT * INTO v_order FROM coupon_orders WHERE tr_id = p_tr_id FOR UPDATE;
    IF NOT FOUND OR v_order.status NOT IN ('pending', 'unknown') THEN
        RETURN jsonb_build_object('ok', false);
    END IF;

    UPDATE coupon_orders SET status = 'failed', error = p_error, updated_at = NOW() WHERE tr_id = p_tr_id;

    UPDATE profiles SET points = COALESCE(points, 0) + v_order.points, updated_at = NOW()
    WHERE id = v_order.user_id
    RETURNING points INTO v_balance;

    IF v_balance IS NOT NULL THEN
        INSERT INTO point_transactions (id, user_id, type, amount, balance_after, reason)
        VALUES ('coupon_refund_' || p_tr_id, v_order.user_id, 'reward', v_order.points, v_balance,
                'e쿠폰 발급 실패 환불: ' || v_order.goods_name);
    END IF;

    RETURN jsonb_build_object('ok', true, 'balance', v_balance);
END;
$$;

-- 이미 발급된 쿠폰의 차감 내역 채우기 (잔액은 교환 이후 변동이 없다고 보고 현재 값 - 이후 쿠폰 차감분으로 계산)
INSERT INTO public.point_transactions (id, user_id, type, amount, balance_after, reason, created_at)
SELECT 'coupon_' || o.tr_id, o.user_id, 'use', -o.points,
       COALESCE(p.points, 0) + COALESCE((SELECT SUM(l.points) FROM public.coupon_orders l
            WHERE l.user_id = o.user_id AND l.status IN ('pending', 'issued', 'unknown') AND l.created_at > o.created_at), 0),
       'e쿠폰 교환: ' || o.goods_name, o.created_at
FROM public.coupon_orders o
JOIN public.profiles p ON p.id = o.user_id
WHERE o.status IN ('issued', 'unknown')
ON CONFLICT (id) DO NOTHING;
