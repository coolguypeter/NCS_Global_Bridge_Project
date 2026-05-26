import { supabase } from '../lib/supabase';

export async function getCurrentSessionUser() {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  return session?.user ?? null;
}

export async function getCurrentSessionUserId() {
  return (await getCurrentSessionUser())?.id ?? null;
}
