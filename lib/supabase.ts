import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabasePublicKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

export const supabasePublic = createClient(supabaseUrl, supabasePublicKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});