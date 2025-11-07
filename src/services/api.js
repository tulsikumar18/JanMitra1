import { supabase } from '../config/supabase';

// Auth Services
export const authService = {
  signUp: async (email, password, userData) => {
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) throw authError;

    const { error: profileError } = await supabase
      .from('users')
      .insert([
        {
          id: authData.user.id,
          ...userData,
        },
      ]);

    if (profileError) throw profileError;

    return authData;
  },

  signIn: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    return data;
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  getCurrentUser: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  },
};

// User Services
export const userService = {
  getProfile: async (userId) => {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;
    return data;
  },

  updateProfile: async (userId, updates) => {
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  updateDeviceToken: async (userId, deviceToken) => {
    const { error } = await supabase
      .from('users')
      .update({ device_token: deviceToken })
      .eq('id', userId);

    if (error) throw error;
  },
};

// Issue Services
export const issueService = {
  createIssue: async (issueData) => {
    const { data, error } = await supabase
      .from('issues')
      .insert([issueData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  getIssues: async (filters = {}) => {
    let query = supabase
      .from('issues')
      .select(`
        *,
        reporter:users!reporter_id(id, name, phone, email, area),
        assigned:users!government_assigned_id(id, name)
      `)
      .order('created_at', { ascending: false });

    if (filters.status) {
      query = query.eq('status', filters.status);
    }

    if (filters.category) {
      query = query.eq('category', filters.category);
    }

    if (filters.reporterId) {
      query = query.eq('reporter_id', filters.reporterId);
    }

    if (filters.area) {
      query = query.eq('reporter.area', filters.area);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data;
  },

  getIssueById: async (issueId) => {
    const { data, error } = await supabase
      .from('issues')
      .select(`
        *,
        reporter:users!reporter_id(id, name, phone, email, area, preferred_language),
        assigned:users!government_assigned_id(id, name)
      `)
      .eq('id', issueId)
      .maybeSingle();

    if (error) throw error;
    return data; // Will be null if deleted
  },

  updateIssue: async (issueId, updates) => {
    console.log('=== UPDATE ISSUE DEBUG ===');
    console.log('Issue ID:', issueId);
    console.log('Updates:', JSON.stringify(updates, null, 2));
    
    const { data, error} = await supabase
      .from('issues')
      .update(updates)
      .eq('id', issueId)
      .select();

    console.log('Update response data:', data);
    console.log('Update response error:', error);
    console.log('==========================');

    if (error) {
      console.error('UPDATE FAILED:', error);
      throw error;
    }
    return data && data.length > 0 ? data[0] : data;
  },

  getStatusHistory: async (issueId) => {
    const { data, error } = await supabase
      .from('status_history')
      .select('*')
      .eq('issue_id', issueId)
      .order('changed_at', { ascending: false });

    if (error) {
      console.error('Error fetching status history:', error);
      return [];
    }
    return data || [];
  },

  deleteIssue: async (issueId) => {
    // First, delete all media associated with this issue
    // This frees up space by removing base64 data from database
    const { error: mediaError } = await supabase
      .from('issue_media')
      .delete()
      .eq('issue_id', issueId);

    if (mediaError) {
      console.error('Error deleting media:', mediaError);
      // Continue with issue deletion even if media deletion fails
    }

    // Delete the issue
    const { error } = await supabase
      .from('issues')
      .delete()
      .eq('id', issueId);

    if (error) throw error;
    
    console.log(`Issue ${issueId} and all associated media deleted`);
  },
};

// Media Services
export const mediaService = {
  uploadMedia: async (file, issueId, fileType) => {
    try {
      console.log('Starting base64 upload for file:', file.uri);
      
      const fileExt = file.uri.split('.').pop();
      const fileName = `${issueId}_${Date.now()}.${fileExt}`;

      // Import ImageManipulator for compression
      const { manipulateAsync, SaveFormat } = require('expo-image-manipulator');
      
      // Compress image to smaller size to prevent crashes
      const compressedImage = await manipulateAsync(
        file.uri,
        [{ resize: { width: 800 } }], // Resize to max 800px width (smaller)
        { compress: 0.5, format: SaveFormat.JPEG } // 50% quality (more compression)
      );

      // Convert compressed image to base64
      const response = await fetch(compressedImage.uri);
      const blob = await response.blob();
      
      // Convert blob to base64
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      
      console.log('File compressed and converted to base64, size:', base64.length);

      // Save base64 directly to database
      const { data, error } = await supabase
        .from('issue_media')
        .insert([
          {
            issue_id: issueId,
            file_type: fileType,
            file_url: base64, // Store base64 directly
            original_filename: file.name || fileName,
            file_size: blob.size,
          },
        ])
        .select()
        .single();

      if (error) {
        console.error('Database insert error:', error);
        throw new Error(`Database error: ${error.message}`);
      }
      
      console.log('Media saved to database with base64');
      return data;
    } catch (error) {
      console.error('Media upload failed:', error);
      throw error;
    }
  },

  getIssueMedia: async (issueId) => {
    const { data, error } = await supabase
      .from('issue_media')
      .select('*')
      .eq('issue_id', issueId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data;
  },
};

// Message Services
export const messageService = {
  sendMessage: async (messageData) => {
    const { data, error } = await supabase
      .from('issue_messages')
      .insert([messageData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  getIssueMessages: async (issueId) => {
    const { data, error } = await supabase
      .from('issue_messages')
      .select(`
        *,
        sender:users(id, name, role)
      `)
      .eq('issue_id', issueId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data;
  },

  markMessageAsRead: async (messageId) => {
    const { error } = await supabase
      .from('issue_messages')
      .update({ read_at: new Date().toISOString() })
      .eq('id', messageId);

    if (error) throw error;
  },
};

// Notification Services
export const notificationService = {
  createNotification: async (notificationData) => {
    const { data, error } = await supabase
      .from('notifications')
      .insert([notificationData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  getUserNotifications: async (userId) => {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;
    return data;
  },

  markNotificationAsRead: async (notificationId) => {
    const { error } = await supabase
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', notificationId);

    if (error) throw error;
  },

  markAllNotificationsAsRead: async (userId) => {
    const { error } = await supabase
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', userId)
      .is('read_at', null);

    if (error) throw error;
  },
};
