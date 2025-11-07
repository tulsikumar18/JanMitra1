-- FIX MESSAGE TYPE CHECK CONSTRAINT

-- Drop the old constraint
ALTER TABLE issue_messages DROP CONSTRAINT IF EXISTS issue_messages_message_type_check;

-- Add new constraint with correct values
ALTER TABLE issue_messages ADD CONSTRAINT issue_messages_message_type_check 
CHECK (message_type IN ('user_query', 'government_response', 'system_notification', 'status_update'));

-- Verify
SELECT constraint_name, check_clause 
FROM information_schema.check_constraints 
WHERE constraint_name = 'issue_messages_message_type_check';
