-- JanMitra Database Schema
-- Run this SQL in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- 1. USERS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone VARCHAR UNIQUE,
  email VARCHAR UNIQUE,
  name VARCHAR NOT NULL,
  role VARCHAR NOT NULL CHECK (role IN ('citizen', 'government')),
  area VARCHAR NOT NULL,
  preferred_language VARCHAR DEFAULT 'en' CHECK (preferred_language IN ('en', 'kn', 'hi')),
  avatar_url VARCHAR,
  device_token VARCHAR, -- For push notifications
  notification_enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_area ON users(area);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);

-- =============================================
-- 2. ISSUES TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS issues (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id UUID REFERENCES users(id) ON DELETE SET NULL,
  category VARCHAR NOT NULL,
  description TEXT,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  address VARCHAR,
  status VARCHAR DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  priority VARCHAR DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  anonymous BOOLEAN DEFAULT FALSE,
  government_assigned_id UUID REFERENCES users(id) ON DELETE SET NULL,
  resolved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_issues_reporter ON issues(reporter_id);
CREATE INDEX IF NOT EXISTS idx_issues_status ON issues(status);
CREATE INDEX IF NOT EXISTS idx_issues_category ON issues(category);
CREATE INDEX IF NOT EXISTS idx_issues_assigned ON issues(government_assigned_id);
CREATE INDEX IF NOT EXISTS idx_issues_location ON issues(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_issues_created_at ON issues(created_at DESC);

-- =============================================
-- 3. ISSUE_MEDIA TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS issue_media (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  file_type VARCHAR CHECK (file_type IN ('image', 'audio')),
  file_url VARCHAR NOT NULL,
  original_filename VARCHAR,
  file_size INTEGER,
  transcription TEXT, -- For audio files
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_issue_media_issue ON issue_media(issue_id);
CREATE INDEX IF NOT EXISTS idx_issue_media_type ON issue_media(file_type);

-- =============================================
-- 4. ISSUE_MESSAGES TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS issue_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  message_type VARCHAR CHECK (message_type IN ('status_update', 'government_response', 'user_query')),
  media_urls TEXT[],
  language VARCHAR NOT NULL DEFAULT 'en',
  translated_message TEXT,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_issue_messages_issue ON issue_messages(issue_id);
CREATE INDEX IF NOT EXISTS idx_issue_messages_sender ON issue_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_issue_messages_created ON issue_messages(created_at DESC);

-- =============================================
-- 5. NOTIFICATIONS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  issue_id UUID REFERENCES issues(id) ON DELETE CASCADE,
  title VARCHAR NOT NULL,
  body TEXT NOT NULL,
  type VARCHAR CHECK (type IN ('issue_update', 'new_message', 'status_change', 'assignment')),
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_issue ON notifications(issue_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read_at);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);

-- =============================================
-- FUNCTIONS AND TRIGGERS
-- =============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for users table
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger for issues table
DROP TRIGGER IF EXISTS update_issues_updated_at ON issues;
CREATE TRIGGER update_issues_updated_at
  BEFORE UPDATE ON issues
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to set resolved_at when status changes to resolved
CREATE OR REPLACE FUNCTION set_resolved_at()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'resolved' AND OLD.status != 'resolved' THEN
    NEW.resolved_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for setting resolved_at
DROP TRIGGER IF EXISTS set_issue_resolved_at ON issues;
CREATE TRIGGER set_issue_resolved_at
  BEFORE UPDATE ON issues
  FOR EACH ROW
  EXECUTE FUNCTION set_resolved_at();

-- =============================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE issue_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE issue_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Users table policies
CREATE POLICY "Users can view their own profile"
  ON users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON users FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Government users can view all users"
  ON users FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid() AND users.role = 'government'
    )
  );

-- Issues table policies
CREATE POLICY "Anyone can view issues"
  ON issues FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create issues"
  ON issues FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Reporters can update their own issues"
  ON issues FOR UPDATE
  USING (auth.uid() = reporter_id);

CREATE POLICY "Government users can update any issue"
  ON issues FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid() AND users.role = 'government'
    )
  );

-- Issue media table policies
CREATE POLICY "Anyone can view issue media"
  ON issue_media FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can upload media"
  ON issue_media FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM issues
      WHERE issues.id = issue_media.issue_id
      AND (issues.reporter_id = auth.uid() OR EXISTS (
        SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'government'
      ))
    )
  );

-- Issue messages table policies
CREATE POLICY "Users can view messages for their issues"
  ON issue_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM issues
      WHERE issues.id = issue_messages.issue_id
      AND (issues.reporter_id = auth.uid() OR issues.government_assigned_id = auth.uid())
    )
    OR
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid() AND users.role = 'government'
    )
  );

CREATE POLICY "Authenticated users can send messages"
  ON issue_messages FOR INSERT
  WITH CHECK (auth.uid() = sender_id);

-- Notifications table policies
CREATE POLICY "Users can view their own notifications"
  ON notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
  ON notifications FOR UPDATE
  USING (auth.uid() = user_id);

-- =============================================
-- STORAGE BUCKETS
-- =============================================

-- Create storage bucket for issue media (run in Supabase Dashboard > Storage)
-- Bucket name: issue-media
-- Public: true
-- File size limit: 10MB
-- Allowed MIME types: image/*, audio/*

-- Note: You need to create this bucket manually in Supabase Dashboard
-- Then set up the following policies:

-- Storage policies (to be set in Supabase Dashboard):
-- 1. Allow authenticated users to upload files
-- 2. Allow anyone to view files
-- 3. Allow file owners to delete their files

-- =============================================
-- SAMPLE DATA (OPTIONAL - FOR TESTING)
-- =============================================

-- Uncomment to insert sample data
/*
-- Insert sample areas
INSERT INTO users (id, name, email, role, area, preferred_language)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'Test Citizen', 'citizen@test.com', 'citizen', 'Koramangala', 'en'),
  ('00000000-0000-0000-0000-000000000002', 'Test Government', 'govt@test.com', 'government', 'Bengaluru Central', 'en');
*/

-- =============================================
-- VIEWS FOR ANALYTICS (OPTIONAL)
-- =============================================

-- View for issue statistics
CREATE OR REPLACE VIEW issue_statistics AS
SELECT
  status,
  category,
  COUNT(*) as count,
  AVG(EXTRACT(EPOCH FROM (resolved_at - created_at))/3600) as avg_resolution_hours
FROM issues
WHERE status = 'resolved'
GROUP BY status, category;

-- View for user statistics
CREATE OR REPLACE VIEW user_statistics AS
SELECT
  role,
  area,
  COUNT(*) as user_count
FROM users
GROUP BY role, area;

-- =============================================
-- COMPLETION MESSAGE
-- =============================================
-- Database schema created successfully!
-- Next steps:
-- 1. Create storage bucket 'issue-media' in Supabase Dashboard
-- 2. Set up storage policies for file uploads
-- 3. Test the schema with sample data
