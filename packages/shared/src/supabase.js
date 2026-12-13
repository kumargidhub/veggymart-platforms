
import { createClient } from "@supabase/supabase-js";

export function createVeggyMartSupabaseClient(url, publishableKey) {
  if (!url || !publishableKey) {
    throw new Error("Missing Supabase configuration.");
  }

  return createClient(url, publishableKey);
}
