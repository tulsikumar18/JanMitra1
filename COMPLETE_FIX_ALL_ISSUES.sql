-- COMPLETE FIX FOR ALL DATABASE ISSUES
-- Run this in Supabase SQL Editor

-- 1. Add language column to issue_messages
ALTER TABLE issue_messages ADD COLUMN IF NOT EXISTS language VARCHAR(10) DEFAULT 'en';

-- 2. Add resolution_image_url to issues table
ALTER TABLE issues ADD COLUMN IF NOT EXISTS resolution_image_url TEXT;
ALTER TABLE issues ADD COLUMN IF NOT EXISTS resolution_message TEXT;
ALTER TABLE issues ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE issues ADD COLUMN IF NOT EXISTS resolved_by UUID REFERENCES users(id);

-- 3. Create status_history table if not exists
CREATE TABLE IF NOT EXISTS status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  old_status VARCHAR(50),
  new_status VARCHAR(50) NOT NULL,
  changed_by UUID REFERENCES users(id),
  changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notes TEXT
);

-- 4. Enable RLS on status_history
ALTER TABLE status_history ENABLE ROW LEVEL SECURITY;

-- 5. Create policies for status_history
DROP POLICY IF EXISTS "Users can view status history" ON status_history;
CREATE POLICY "Users can view status history"
  ON status_history FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Government can insert status history" ON status_history;
CREATE POLICY "Government can insert status history"
  ON status_history FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'government'
    )
  );

-- 6. Create function to automatically log status changes
CREATE OR REPLACE FUNCTION log_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO status_history (issue_id, old_status, new_status, changed_by, notes)
    VALUES (NEW.id, OLD.status, NEW.status, auth.uid(), 'Status updated');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Create trigger for status changes
DROP TRIGGER IF EXISTS issue_status_change_trigger ON issues;
CREATE TRIGGER issue_status_change_trigger
  AFTER UPDATE ON issues
  FOR EACH ROW
  EXECUTE FUNCTION log_status_change();

-- 8. Fix users table to ensure government profiles work
ALTER TABLE users ALTER COLUMN phone DROP NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS organization_name TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS contact_email TEXT;

-- 9. Update issue_messages to include language
UPDATE issue_messages SET language = 'en' WHERE language IS NULL;

-- 10. Refresh schema cache
NOTIFY pgrst, 'reload schema';

-- 11. Verify all columns
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name IN ('issues', 'issue_messages', 'status_history', 'users')
ORDER BY table_name, ordinal_position;
