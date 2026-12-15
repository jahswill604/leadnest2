import '@/app/admin/listing/listing.css';
import { requireAdmin } from '@/lib/admin';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { getOwnerView } from '@/lib/owner-view';
import { NIGERIA_STATES, groupOpen } from '@/lib/locations';
import { readCatalog } from '@/lib/niche-catalog';
import { setCityListedAction, setNicheStatusAction, setOwnerSwitchAction } from './listing-actions';

export const metadata = { title: 'Listing' };
export const dynamic = 'force-dynamic';

// Feature 112 (Handoff 119): the owner lists, unlists or ignores niches and cities, and flips the two switches for their own login.
// Public people see only what is listed. The owner login sees everything only while its switch is on.

type Count = { leads: number; hot_warm: number; last_found: string | null };
type NicheCount = Count & { niche: string };
type CityCount = Count & { city: string };

// A starting guess for the state of a city the engine found. The owner can change it in the dropdown before listing.
const CITY_STATE: Record<string, string> = {
  'Port Harcourt': 'Rivers', Lagos: 'Lagos', Abuja: 'FCT', Ibadan: 'Oyo', Ilorin: 'Kwara', Kaduna: 'Kaduna',
  Kano: 'Kano', Enugu: 'Enugu', Benin: 'Edo', 'Benin City': 'Edo', Owerri: 'Imo', Uyo: 'Akwa Ibom', Warri: 'Delta',
};
// These are not cities, so they can not be listed.
const NOT_CITIES = new Set(['Remote', 'Nationwide']);

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'never');
const counts = (c: Count) => `${c.leads} leads, ${c.hot_warm} hot or warm, last found ${when(c.last_found)}`;

function NicheRow({ name, c, status }: { name: string; c: Count; status: 'listed' | 'new' | 'ignored' }) {
  const btn = (label: string, to: 'listed' | 'unlisted' | 'ignored', main = false) => (
    <form action={setNicheStatusAction}>
      <input type="hidden" name="name" value={name} />
      <input type="hidden" name="status" value={to} />
      <button type="submit" className={main ? 'lst-btn lst-btn-main' : 'lst-btn'}>{label}</button>
    </form>
  );
  return (
    <div className="lst-row">
      <div>
        <span className="lst-name">{name}</span>
        <span className="lst-badge">{status === 'listed' ? 'Listed' : status === 'ignored' ? 'Ignored' : 'Not listed'}</span>
        <div className="lst-meta">{counts(c)}</div>
      </div>
      <div className="lst-actions">
        {status === 'listed' ? btn('Unlist', 'unlisted') : btn('List it', 'listed', true)}
        {status === 'new' ? btn('Ignore', 'ignored') : null}
        {status === 'ignored' ? btn('Restore', 'unlisted') : null}
      </div>
    </div>
  );
}

export default async function ListingPage() {
  const userId = await requireAdmin();
  const db = createAdminSupabase();
  const [catalog, nRes, cRes, oRes, view] = await Promise.all([
    readCatalog(),
    db.rpc('listing_niche_counts'),
    db.rpc('listing_city_counts'),
    db.from('open_locations').select('state, city'),
    getOwnerView(userId),
  ]);
  const failed = !catalog || nRes.error || cRes.error || oRes.error;

  const nicheCounts = new Map(((nRes.data ?? []) as NicheCount[]).map((r) => [r.niche, r]));
  const names = new Set<string>([...(catalog ?? []).map((r) => r.name), ...nicheCounts.keys()]);
  const state = new Map((catalog ?? []).map((r) => [r.name, r]));
  const empty: Count = { leads: 0, hot_warm: 0, last_found: null };
  const all = [...names].map((name) => {
    const row = state.get(name);
    const status: 'listed' | 'new' | 'ignored' = row?.listed ? 'listed' : row?.ignored ? 'ignored' : 'new';
    return { name, status, c: nicheCounts.get(name) ?? empty };
  });
  const byBest = (a: { c: Count }, b: { c: Count }) => b.c.hot_warm - a.c.hot_warm || b.c.leads - a.c.leads;
  const fresh = all.filter((n) => n.status === 'new').sort(byBest);
  const listed = all.filter((n) => n.status === 'listed').sort(byBest);
  const ignored = all.filter((n) => n.status === 'ignored').sort(byBest);

  const open = groupOpen(oRes.data);
  const listedCity = new Map<string, string>();
  open.forEach((o) => o.cities.forEach((c) => listedCity.set(c, o.state)));
  const cityCounts = new Map(((cRes.data ?? []) as CityCount[]).map((r) => [r.city, r]));
  const cityNames = [...new Set<string>([...cityCounts.keys(), ...listedCity.keys()])].filter((c) => !NOT_CITIES.has(c));
  const cities = cityNames
    .map((city) => ({ city, c: cityCounts.get(city) ?? empty, state: listedCity.get(city) ?? '' }))
    .sort((a, b) => Number(!!b.state) - Number(!!a.state) || byBest(a, b));

  const toggle = (key: 'niches' | 'places', on: boolean, title: string, text: string) => (
    <div className="lst-switch">
      <div>
        <strong>{title}</strong>
        <div className="lst-meta">{text}</div>
      </div>
      <form action={setOwnerSwitchAction}>
        <input type="hidden" name="key" value={key} />
        <input type="hidden" name="on" value={on ? '0' : '1'} />
        <button type="submit" className={on ? 'lst-btn lst-btn-main' : 'lst-btn'} aria-pressed={on}>{on ? 'On' : 'Off'}</button>
      </form>
    </div>
  );

  return (
    <div className="lst">
      <div>
        <h1>Listing</h1>
        <p className="lst-sub">Choose which niches and cities everyone sees. Nothing shows to the public until you list it.</p>
      </div>

      {failed ? <p className="lst-card" role="alert">Some data could not be loaded. Refresh in a moment. If it keeps happening, check that migration 20261216010000 is applied.</p> : null}

      <section className="lst-card" aria-labelledby="lst-sw">
        <h2 id="lst-sw">Your own account</h2>
        <p className="lst-note">These two switches only change what your own login sees in the app. Other people are not affected.</p>
        {toggle('niches', view.allNiches, 'See every niche', 'On: your app shows every niche, listed or not. Off: only listed niches.')}
        {toggle('places', view.allPlaces, 'See every city', 'On: your app shows leads from every city and a City filter. Off: your own listed city only.')}
      </section>

      <section className="lst-card" aria-labelledby="lst-new">
        <h2 id="lst-new">New niches found ({fresh.length})</h2>
        {fresh.length === 0 ? <p className="lst-note">Nothing new right now.</p> : fresh.map((n) => <NicheRow key={n.name} {...n} />)}
      </section>

      <section className="lst-card" aria-labelledby="lst-on">
        <h2 id="lst-on">Listed niches ({listed.length})</h2>
        {listed.map((n) => <NicheRow key={n.name} {...n} />)}
      </section>

      <section className="lst-card" aria-labelledby="lst-city">
        <h2 id="lst-city">Cities ({cities.length})</h2>
        <p className="lst-note">A listed city can be chosen by people in onboarding, and they then see leads from that city.</p>
        {cities.map(({ city, c, state: st }) => (
          <div className="lst-row" key={city}>
            <div>
              <span className="lst-name">{city}</span>
              <span className="lst-badge">{st ? `Listed, ${st}` : 'Not listed'}</span>
              <div className="lst-meta">{counts(c)}</div>
            </div>
            <div className="lst-actions">
              {st ? (
                <form action={setCityListedAction}>
                  <input type="hidden" name="city" value={city} />
                  <input type="hidden" name="state" value={st} />
                  <input type="hidden" name="on" value="0" />
                  <button type="submit" className="lst-btn">Unlist</button>
                </form>
              ) : (
                <form action={setCityListedAction} className="lst-actions">
                  <input type="hidden" name="city" value={city} />
                  <input type="hidden" name="on" value="1" />
                  <select name="state" className="lst-select" defaultValue={CITY_STATE[city] ?? ''} aria-label={`State of ${city}`} required>
                    <option value="" disabled>State</option>
                    {NIGERIA_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <button type="submit" className="lst-btn lst-btn-main">List it</button>
                </form>
              )}
            </div>
          </div>
        ))}
      </section>

      {ignored.length > 0 ? (
        <section className="lst-card" aria-labelledby="lst-ign">
          <h2 id="lst-ign">Ignored niches ({ignored.length})</h2>
          {ignored.map((n) => <NicheRow key={n.name} {...n} />)}
        </section>
      ) : null}
    </div>
  );
}
