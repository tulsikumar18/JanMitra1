-- ============================================
-- COMPLETE DATABASE FIX - RUN THIS ONCE
-- ============================================
-- This fixes all database issues in one go
-- ============================================

-- STEP 1: Make title column nullable (it's currently required but form doesn't have it)
-- ============================================
ALTER TABLE issues ALTER COLUMN title DROP NOT NULL;

-- STEP 2: Set default value for title
-- ============================================
ALTER TABLE issues ALTER COLUMN title SET DEFAULT 'Untitled Issue';

-- STEP 3: Verify is_anonymous column exists
-- ============================================
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'issues' 
        AND column_name = 'is_anonymous'
    ) THEN
        ALTER TABLE issues ADD COLUMN is_anonymous BOOLEAN DEFAULT FALSE;
    END IF;
END $$;

-- STEP 4: Refresh schema cache
-- ============================================
NOTIFY pgrst, 'reload schema';

-- STEP 5: Verify all columns
-- ============================================
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'issues'
ORDER BY ordinal_position;

-- ============================================
-- EXPECTED OUTPUT:
-- ============================================
-- You should see:
-- - title: nullable = YES, default = 'Untitled Issue'
-- - is_anonymous: nullable = YES, default = false
-- - All other columns as before
