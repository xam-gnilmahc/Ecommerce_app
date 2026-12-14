import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import setting from '../config/setting';
import { offlineAwareFetch } from '../utils/network';

// The session must live on the device. Without this the login is lost on every
// restart and the cart calls go out as an anonymous user, so RLS blocks them.
export const supabase = createClient(
  setting.SUPABASE_URL,
  setting.SUPABASE_KEY,
  {
    auth: {
      storage: AsyncStorage,
      persistSession: true,
      // No token refresh. The access token has a long life in Supabase.
      // When it ends, the user signs in again.
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: offlineAwareFetch,
    },
  },
);
