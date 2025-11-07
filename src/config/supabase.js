import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

// Try multiple ways to get environment variables
const supabaseUrl = 
  Constants.expoConfig?.extra?.EXPO_PUBLIC_SUPABASE_URL || 
  Constants.manifest?.extra?.EXPO_PUBLIC_SUPABASE_URL ||
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  'https://jbmmuyoxvwhxafeosvms.supabase.co'; // Fallback

const supabaseAnonKey = 
  Constants.expoConfig?.extra?.EXPO_PUBLIC_SUPABASE_ANON_KEY || 
  Constants.manifest?.extra?.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpibW11eW94dndoeGFmZW9zdm1zIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwODU4MjUsImV4cCI6MjA3NzY2MTgyNX0.1pcx5AnN0a3jAFtyB958Xkx10SCwzEjWtsDkbzexOws'; // Fallback

console.log('🔧 Supabase Config:', {
  url: supabaseUrl ? '✅ Loaded' : '❌ Missing',
  key: supabaseAnonKey ? '✅ Loaded' : '❌ Missing'
});

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
