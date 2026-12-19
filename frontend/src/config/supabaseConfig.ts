export const SUPABASE_URL: string =
  'https://oeqvqjdcxzrvadiliugg.supabase.co';

export const SUPABASE_ANON_KEY: string =
  'sb_publishable_Z38FNWAgRoenXG0vgcW7xw_3UUQUp3J';

export function isSupabaseConfigured(): boolean {
  return (
    Boolean(SUPABASE_URL) &&
    SUPABASE_URL.startsWith('https://') &&
    Boolean(SUPABASE_ANON_KEY) &&
    SUPABASE_ANON_KEY !== 'PASTE_YOUR_SUPABASE_ANON_KEY_HERE' &&
    SUPABASE_ANON_KEY.trim().length > 20
  );
}