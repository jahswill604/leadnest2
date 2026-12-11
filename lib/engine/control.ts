import { createAdminSupabase } from '@/lib/supabase/admin';

// The pause switch lives in public.engine_control (one row, id = 1).
export async function isPaused(): Promise<boolean> {
  const { data } = await createAdminSupabase().from('engine_control').select('paused').eq('id', 1).single();
  return data?.paused === true;
}

export async function setPaused(paused: boolean, reason: string | null) {
  await createAdminSupabase()
    .from('engine_control')
    .update({
      paused,
      pause_reason: paused ? reason : null,
      paused_at: paused ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', 1);
}
