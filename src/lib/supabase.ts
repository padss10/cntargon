import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Check if credentials are valid before initializing
const isConfigured = supabaseUrl && supabaseUrl.startsWith('http') && supabaseAnonKey;

if (!isConfigured) {
  console.warn(
    'Supabase credentials missing or invalid. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in the Secrets panel.'
  );
}

// Export a proxy or a dummy client that throws a descriptive error only when used
export const supabase = isConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : new Proxy({} as any, {
      get: (_, prop) => {
        if (prop === 'then') return undefined; // Handle potential promise-like behavior
        return () => {
          throw new Error(
            'Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment variables in the Settings/Secrets menu.'
          );
        };
      },
    });
