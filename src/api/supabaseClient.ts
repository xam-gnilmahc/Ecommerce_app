import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import setting from '../config/setting';
import { offlineAwareFetch } from '../utils/network';

// Session must persist on the device; without it the login is lost on restart,
// cart calls go out anonymous, and RLS blocks them.
export const supabase = createClient(
  setting.SUPABASE_URL,
  setting.SUPABASE_KEY,
  {
    auth: {
      storage: AsyncStorage,
      persistSession: true,
      // No token refresh: Supabase access tokens are long-lived; when it ends,
      // the user signs in again.
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: offlineAwareFetch,
    },
  },
);
