-- ========================================
-- FIX ROW LEVEL SECURITY (RLS) POLICIES
-- ========================================
-- Run these queries in Supabase SQL Editor
-- This will allow government users to update issues

-- 1. Check current RLS status
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename = 'issues';

-- 2. Drop existing policies (if any are blocking)
DROP POLICY IF EXISTS "Government can update issues" ON issues;
DROP POLICY IF EXISTS "Users can update their own issues" ON issues;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON issues;

-- 3. Create new comprehensive update policy
CREATE POLICY "Allow government to update all issues"
ON issues
FOR UPDATE
TO authenticated
USING (
  -- Government users can update any issue
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'government'
  )
  OR
  -- Citizens can update their own issues
  reporter_id = auth.uid()
)
WITH CHECK (
  -- Government users can set any values
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'government'
  )
  OR
  -- Citizens can only update their own issues
  reporter_id = auth.uid()
);

-- 4. Verify the policy was created
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'issues';

-- 5. Test update directly (replace with your actual issue ID and user ID)
-- UPDATE issues 
-- SET status = 'resolved',
--     resolution_message = 'Test resolution',
--     resolved_at = NOW(),
--     resolved_by = '7c73d77a-5536-4578-909f-b065ecb613ff'
-- WHERE id = 'd60a91c8-63fa-4606-a712-ebef7e9faf68';

-- 6. Verify the update worked
-- SELECT id, status, resolution_message, resolved_at, resolved_by
-- FROM issues
-- WHERE id = 'd60a91c8-63fa-4606-a712-ebef7e9faf68';

-- ========================================
-- ALTERNATIVE: DISABLE RLS TEMPORARILY
-- ========================================
-- If policies are too complex, you can disable RLS
-- WARNING: This removes security! Only for testing!

-- ALTER TABLE issues DISABLE ROW LEVEL SECURITY;

-- ========================================
-- RE-ENABLE RLS (if you disabled it)
-- ========================================
-- ALTER TABLE issues ENABLE ROW LEVEL SECURITY;
