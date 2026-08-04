-- =========================================================================
-- DATABASE MIGRATION: Parent Authentication & Row Level Security (RLS)
-- Run this script in the Supabase SQL Editor.
-- =========================================================================

-- 1. Add parent_id column to bags table
ALTER TABLE bags 
ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES auth.users(id) DEFAULT auth.uid();

-- 2. Enable Row Level Security (RLS) on all tables
ALTER TABLE bags ENABLE ROW LEVEL SECURITY;
ALTER TABLE telemetry ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_status ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS Policies for 'bags' table
-- Allow users to select their own bags
CREATE POLICY select_own_bags ON bags 
    FOR SELECT 
    TO authenticated 
    USING (parent_id = auth.uid());

-- Allow users to insert their own bags
CREATE POLICY insert_own_bags ON bags 
    FOR INSERT 
    TO authenticated 
    WITH CHECK (parent_id = auth.uid());

-- Allow users to update their own bags
CREATE POLICY update_own_bags ON bags 
    FOR UPDATE 
    TO authenticated 
    USING (parent_id = auth.uid())
    WITH CHECK (parent_id = auth.uid());

-- Allow users to delete their own bags
CREATE POLICY delete_own_bags ON bags 
    FOR DELETE 
    TO authenticated 
    USING (parent_id = auth.uid());


-- 4. Create RLS Policies for 'telemetry' table
-- Allow users to select telemetry for bags they own
CREATE POLICY select_own_telemetry ON telemetry 
    FOR SELECT 
    TO authenticated 
    USING (
        EXISTS (
            SELECT 1 FROM bags 
            WHERE bags.id = telemetry.bag_id 
              AND bags.parent_id = auth.uid()
        )
    );

-- Note: The Python simulator uses the Service Role Key which bypasses RLS.
-- Therefore, we do not need to add an INSERT policy for the simulator.
-- If the simulator ever uses the anon key, you would add an INSERT policy here.


-- 5. Create RLS Policies for 'device_status' table
-- Allow users to select status for bags they own
CREATE POLICY select_own_device_status ON device_status 
    FOR SELECT 
    TO authenticated 
    USING (
        EXISTS (
            SELECT 1 FROM bags 
            WHERE bags.id = device_status.bag_id 
              AND bags.parent_id = auth.uid()
        )
    );


-- =========================================================================
-- MIGRATION: Assigning existing bags to the Demo User
-- =========================================================================
-- STEP A: Sign up 'demo@gmail.com' with password 'demo123' through the new Web UI.
-- STEP B: Go to the Supabase Authentication page, find 'demo@gmail.com', and copy their User ID (UUID).
-- STEP C: Replace 'PASTE_DEMO_USER_UUID_HERE' below with the copied UUID and run the query.

-- UPDATE bags 
-- SET parent_id = 'PASTE_DEMO_USER_UUID_HERE' 
-- WHERE parent_id IS NULL;
