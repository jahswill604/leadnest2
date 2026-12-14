// Feature 086. Turns the flat engine_log lines into the cards shown in the live activity: one card per web search
// (with its lines inside, opened by a tap), and single lines for everything else. No database, no network.
export type LogLine = { id: number; at: string; source: string; message: string };
export type LineKind = 'saved' | 'check' | 'skipped' | 'error' | 'plain';
export type Group = {
  id: number; // id of the first line in the card
  at: string;
  kind: 'search' | 'line';
  title: string;
  summary: string;
  state: 'running' | 'done' | 'failed';
  repeats: number; // identical single lines in a row, shown as "x3"
  lines: LogLine[]; // the lines inside a search card, oldest first
};

const SEARCHING = 'Search: searching ';
const STANDALONE = /^Search: (step done|step time is up|first run|\d+ searches ready|Resting|Daily cap|Firecrawl has no|stopped|\d+ failures)/;

export function kindOf(message: string): LineKind {
  const m = message.replace(/^Search:\s*/, '');
  if (/^SAVED/.test(m)) return 'saved';
  if (/^UNCLEAR/.test(m)) return 'check';
  if (/^skipped/.test(m)) return 'skipped';
  if (/ERROR|FAILED|failed|PAUSED/.test(m)) return 'error';
  return 'plain';
}

/** `lines` come newest first (as the server sends them). The cards come back newest first too. `now` and `runningMs` decide whether an unfinished search is still running. */
export function groupLines(lines: LogLine[], now: number, runningMs = 60_000): Group[] {
  const oldestFirst = [...lines].reverse();
  const out: Group[] = [];
  let open: Group | null = null;
  const lastAt = new Map<Group, number>();

  const single = (l: LogLine) => {
    const prev = out[out.length - 1];
    if (prev && prev.kind === 'line' && prev.title === l.message) { prev.repeats += 1; prev.at = l.at; return; }
    out.push({ id: l.id, at: l.at, kind: 'line', title: l.message, summary: '', state: 'done', repeats: 1, lines: [] });
  };

  for (const l0 of oldestFirst) {
    const m = l0.message.replace(/^Search:\s+/, 'Search: '); // the runner writes indented lines ("Search:   result:")
    const l = { ...l0, message: m };
    if (m.startsWith(SEARCHING)) {
      open = { id: l.id, at: l.at, kind: 'search', title: m.slice(SEARCHING.length), summary: '', state: 'running', repeats: 1, lines: [] };
      out.push(open);
      lastAt.set(open, Date.parse(l.at));
      continue;
    }
    if (open && m.startsWith('Search: ') && !STANDALONE.test(m)) {
      lastAt.set(open, Date.parse(l.at));
      if (m.startsWith('Search: result:')) {
        open.summary = m.slice('Search: result:'.length).trim();
        open.state = 'done';
        open = null;
      } else if (m.startsWith('Search: search failed')) {
        open.summary = m.slice('Search: '.length);
        open.state = 'failed';
        open = null;
      } else {
        open.lines.push({ ...l, message: m.slice('Search: '.length).trim() });
      }
      continue;
    }
    if (open && STANDALONE.test(m)) {
      if (!open.summary) { open.summary = 'stopped before it finished'; open.state = 'done'; }
      open = null;
    }
    single(l);
  }
  // A search that never wrote its result and has been quiet for a while was cut off.
  for (const g of out) {
    if (g.kind === 'search' && g.state === 'running' && now - (lastAt.get(g) ?? 0) > runningMs) { g.state = 'done'; g.summary = g.summary || 'stopped before it finished'; }
  }
  return out.reverse();
}

export function countsOf(g: Group) {
  let saved = 0, check = 0, skipped = 0;
  for (const l of g.lines) { const k = kindOf(l.message); if (k === 'saved') saved++; else if (k === 'check') check++; else if (k === 'skipped') skipped++; }
  return { saved, check, skipped };
}
