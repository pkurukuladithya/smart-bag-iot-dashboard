// LittleGurd Mobile — Supabase client instance
// IMPORTANT: URL polyfill must be imported first for React Native compatibility
import 'react-native-url-polyfill/auto';

import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabaseConfig';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    // Disable auto-refresh for simplicity (read-only dashboard)
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});
