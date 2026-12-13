import { createVeggyMartSupabaseClient } from "@veggymart/shared/supabase";

export const supabase = createVeggyMartSupabaseClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
);