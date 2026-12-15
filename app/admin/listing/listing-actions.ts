'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { logEvent } from '@/lib/engine/events';
import { NICHES } from '@/lib/site';
import { NIGERIA_STATES } from '@/lib/locations';
import { toIcon } from '@/lib/niche-options';

// Feature 112 (Handoff 119): the owner's Listing actions. Every action checks the owner again, and every value is checked on the server.

const clean = (v: FormDataEntryValue | null) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

function refresh() {
  revalidatePath('/admin/listing');
  revalidatePath('/dashboard', 'layout');
  revalidatePath('/onboarding');
}

/** List, unlist or ignore one niche. Listing it shows it to everyone at once. */
export async function setNicheStatusAction(fd: FormData): Promise<void> {
  await requireAdmin();
  const name = clean(fd.get('name'));
  const status = clean(fd.get('status'));
  if (name.length < 2 || name.length > 60) return;
  if (status !== 'listed' && status !== 'unlisted' && status !== 'ignored') return;
  const db = createAdminSupabase();
  const flags = { listed: status === 'listed', ignored: status === 'ignored', updated_at: new Date().toISOString() };

  const found = await db.from('niche_catalog').select('name').eq('name', name).maybeSingle();
  if (found.error) {
    console.error('listing: read niche failed', found.error.message);
    return;
  }
  const res = found.data
    ? await db.from('niche_catalog').update(flags).eq('name', name)
    : await db.from('niche_catalog').insert({
        name,
        text: NICHES.find((n) => n.name === name)?.text ?? `Leads for ${name}.`,
        icon: toIcon(NICHES.find((n) => n.name === name)?.icon),
        ...flags,
      });
  if (res.error) {
    console.error('listing: save niche failed', res.error.message);
    return;
  }
  await logEvent('owner_action', `Owner set niche "${name}" to ${status}.`);
  refresh();
}

/** List a city for the public (with its state), or take it off the list. */
export async function setCityListedAction(fd: FormData): Promise<void> {
  await requireAdmin();
  const city = clean(fd.get('city'));
  const state = clean(fd.get('state'));
  const on = clean(fd.get('on')) === '1';
  if (city.length < 2 || city.length > 120) return;
  if (!(NIGERIA_STATES as readonly string[]).includes(state)) return;
  const db = createAdminSupabase();
  const res = on
    ? await db.from('open_locations').upsert({ state, city }, { onConflict: 'state,city', ignoreDuplicates: true })
    : await db.from('open_locations').delete().eq('state', state).eq('city', city);
  if (res.error) {
    console.error('listing: save city failed', res.error.message);
    return;
  }
  await logEvent('owner_action', `Owner ${on ? 'listed' : 'unlisted'} ${city}, ${state}.`);
  refresh();
}

/** The owner's two switches for their own login. */
export async function setOwnerSwitchAction(fd: FormData): Promise<void> {
  const userId = await requireAdmin();
  const key = clean(fd.get('key'));
  const on = clean(fd.get('on')) === '1';
  if (key !== 'niches' && key !== 'places') return;
  const patch = key === 'niches' ? { see_all_niches: on } : { see_all_places: on };
  const res = await createAdminSupabase()
    .from('owner_view_switches')
    .upsert({ user_id: userId, ...patch, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (res.error) {
    console.error('listing: save switch failed', res.error.message);
    return;
  }
  refresh();
}
