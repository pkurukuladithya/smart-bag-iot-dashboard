-- Fix for simulator error:
-- "new row violates row-level security policy for table telemetry"
--
-- Run this once in Supabase Dashboard > SQL Editor.

ALTER TABLE public.telemetry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_status ENABLE ROW LEVEL SECURITY;

-- device_status upsert needs a unique constraint/index on bag_id.
WITH ranked_status AS (
    SELECT
        ctid,
        row_number() OVER (
            PARTITION BY bag_id
            ORDER BY updated_at DESC NULLS LAST, last_seen DESC NULLS LAST, ctid DESC
        ) AS row_num
    FROM public.device_status
)
DELETE FROM public.device_status ds
USING ranked_status rs
WHERE ds.ctid = rs.ctid
  AND rs.row_num > 1;

CREATE UNIQUE INDEX IF NOT EXISTS device_status_bag_id_key
    ON public.device_status (bag_id);

DROP POLICY IF EXISTS insert_own_telemetry ON public.telemetry;
CREATE POLICY insert_own_telemetry
    ON public.telemetry
    FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM public.bags
            WHERE bags.id = telemetry.bag_id
              AND bags.parent_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS insert_own_device_status ON public.device_status;
CREATE POLICY insert_own_device_status
    ON public.device_status
    FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM public.bags
            WHERE bags.id = device_status.bag_id
              AND bags.parent_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS update_own_device_status ON public.device_status;
CREATE POLICY update_own_device_status
    ON public.device_status
    FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.bags
            WHERE bags.id = device_status.bag_id
              AND bags.parent_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM public.bags
            WHERE bags.id = device_status.bag_id
              AND bags.parent_id = auth.uid()
        )
    );
