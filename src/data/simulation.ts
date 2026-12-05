/* ---------------------------------------------------------------------------
 * Static data for the lead-gen office: agents, stations, waypoint graph,
 * niches, scripted choreography and lead/terminal text generators.
 * ------------------------------------------------------------------------- */

export type AgentId = 'scout' | 'nova' | 'blaze' | 'ace';
export const AGENT_IDS: AgentId[] = ['scout', 'nova', 'blaze', 'ace'];

export type StationId =
  | 'server'
  | 'analyst'
  | 'research'
  | 'whiteboard'
  | 'comms'
  | 'coffee'
  | 'inbox'
  | 'revenue'
  | 'handoffComms';

export type VisualState = 'idle' | 'walk' | 'type' | 'handoff' | 'celebrate' | 'coffee' | 'point';
export type NicheId = 'saas' | 'realestate' | 'agency' | 'clinic';

export interface AgentDef {
  id: AgentId;
  name: string;
  index: string;
  role: string;
  color: string;
  dark: string;
  accessory: 'antenna' | 'goggles' | 'headset' | 'cap';
  baselineAccuracy: number;
}

export const AGENTS: Record<AgentId, AgentDef> = {
  scout: {
    id: 'scout', name: 'Scout', index: 'Agent 01', role: 'Data & intent scraper',
    color: '#22d3ee', dark: '#0e7490', accessory: 'antenna', baselineAccuracy: 97.4,
  },
  nova: {
    id: 'nova', name: 'Nova', index: 'Agent 02', role: 'Lead enrichment & ICP qualifier',
    color: '#a78bfa', dark: '#6d28d9', accessory: 'goggles', baselineAccuracy: 98.1,
  },
  blaze: {
    id: 'blaze', name: 'Blaze', index: 'Agent 03', role: 'Hyper-personalized outreach',
    color: '#fbbf24', dark: '#d97706', accessory: 'headset', baselineAccuracy: 96.6,
  },
  ace: {
    id: 'ace', name: 'Ace', index: 'Agent 04', role: 'Reply handler & meeting booker',
    color: '#34d399', dark: '#047857', accessory: 'cap', baselineAccuracy: 95.9,
  },
};

/* ------------------------------ Stations ---------------------------------- */

export interface Station {
  id: StationId;
  label: string;
  x: number; // where an agent stands
  z: number;
  yaw: number; // facing (forward = +z, yaw = atan2(dx, dz))
}

export const STATIONS: Record<StationId, Station> = {
  server: { id: 'server', label: 'Server rack terminal', x: -7, z: -5, yaw: Math.PI },
  analyst: { id: 'analyst', label: "Analyst's desk", x: -3, z: -2.3, yaw: Math.PI },
  research: { id: 'research', label: 'Dual-monitor research desk', x: 2, z: -2.4, yaw: Math.PI },
  whiteboard: { id: 'whiteboard', label: 'Scoring whiteboard', x: 5.6, z: -6.0, yaw: Math.PI },
  comms: { id: 'comms', label: 'Comms pod', x: -6, z: 3.2, yaw: Math.PI },
  coffee: { id: 'coffee', label: 'Coffee station', x: -8.3, z: 2.5, yaw: -Math.PI / 2 },
  inbox: { id: 'inbox', label: 'Inbox desk', x: 8.4, z: 3.2, yaw: Math.PI },
  revenue: { id: 'revenue', label: 'Revenue & calendar board', x: 8.6, z: -5.9, yaw: Math.PI },
  handoffComms: { id: 'handoffComms', label: 'Handoff lane', x: -4.2, z: 1.0, yaw: -0.69 },
};

/* ------------------------- Waypoint graph + pathing ----------------------- */

const NODES: Record<string, [number, number]> = {
  k_a: [-8.3, -0.5], k_b: [-7, -0.5], k_c: [-4.2, -0.5], k_d: [-3, -0.5], k_e: [0, -0.5],
  k_f: [2, -0.5], k_g: [4, -0.5], k_h: [5.6, -0.5], k_j: [7, -0.5], k_i: [8.6, -0.5],
  p_comms: [-4.2, 3.2], p_inbox: [7, 3.2],
};
(Object.keys(STATIONS) as StationId[]).forEach((id) => {
  NODES[id] = [STATIONS[id].x, STATIONS[id].z];
});

const EDGES: [string, string][] = [
  ['k_a', 'k_b'], ['k_b', 'k_c'], ['k_c', 'k_d'], ['k_d', 'k_e'], ['k_e', 'k_f'],
  ['k_f', 'k_g'], ['k_g', 'k_h'], ['k_h', 'k_j'], ['k_j', 'k_i'],
  ['k_a', 'coffee'], ['k_b', 'server'], ['k_d', 'analyst'], ['k_f', 'research'],
  ['k_h', 'whiteboard'], ['k_c', 'handoffComms'], ['handoffComms', 'p_comms'], ['p_comms', 'comms'],
  ['k_j', 'p_inbox'], ['p_inbox', 'inbox'], ['k_i', 'revenue'],
];

const GRAPH: Record<string, string[]> = {};
EDGES.forEach(([a, b]) => {
  (GRAPH[a] ||= []).push(b);
  (GRAPH[b] ||= []).push(a);
});

const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function nearestNode(x: number, z: number): string {
  let best = '';
  let bd = Infinity;
  for (const k of Object.keys(NODES)) {
    const d = dist(NODES[k], [x, z]);
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}

/** Dijkstra over the aisle graph. Returns the waypoints to walk, in order. */
export function findPath(fromX: number, fromZ: number, to: StationId): [number, number][] {
  const start = nearestNode(fromX, fromZ);
  const d: Record<string, number> = {};
  const prev: Record<string, string> = {};
  const open = new Set<string>(Object.keys(NODES));
  open.forEach((k) => (d[k] = Infinity));
  d[start] = 0;
  while (open.size) {
    let u = '';
    let m = Infinity;
    for (const k of open) if (d[k] < m) { m = d[k]; u = k; }
    if (!u) break;
    open.delete(u);
    if (u === to) break;
    for (const v of GRAPH[u] ?? []) {
      const nd = d[u] + dist(NODES[u], NODES[v]);
      if (nd < d[v]) { d[v] = nd; prev[v] = u; }
    }
  }
  const out: [number, number][] = [];
  let cur: string | undefined = to;
  while (cur && cur !== start) {
    out.unshift(NODES[cur]);
    cur = prev[cur];
  }
  if (dist(NODES[start], [fromX, fromZ]) > 0.05) out.unshift(NODES[start]);
  return out;
}

/* ------------------------------- Niches ----------------------------------- */

export interface Niche {
  id: NicheId;
  label: string;
  source: string;
  targets: string;
  titles: string[];
  companies: string[];
  signals: string[];
  deal: number; // monthly retainer value
  hook: string;
  replies: string[];
}

export const NICHES: Record<NicheId, Niche> = {
  saas: {
    id: 'saas', label: 'B2B SaaS', source: 'LinkedIn & Apollo', targets: 'SaaS founders hiring',
    titles: ['CEO', 'Founder', 'VP Sales', 'Head of Growth'],
    companies: ['FlowStack', 'Beamly', 'Nimbus Labs', 'Stackwise', 'Loopcraft', 'Pylon HQ', 'Quillbase'],
    signals: ['hiring 3 SDRs', 'closing a Series A', 'launching a new pricing page', 'posting 4 sales roles'],
    deal: 5000, hook: 'cut SDR cost while doubling qualified pipeline',
    replies: ['Sounds interesting, can you send times?', 'We are evaluating options this quarter.', 'Not now, circle back in Q3 (timing objection).'],
  },
  realestate: {
    id: 'realestate', label: 'Real Estate Agencies', source: 'Zillow & LinkedIn', targets: 'brokerage owners listing 20+ homes',
    titles: ['Broker / Owner', 'Team Lead', 'Managing Director'],
    companies: ['Harbor & Pine Realty', 'Keystone Homes', 'BrightDoor Realty', 'Summit Row Group', 'Oakline Estates'],
    signals: ['listing 24 new homes', 'opening a second office', 'recruiting 5 agents'],
    deal: 3500, hook: 'fill your calendar with pre-qualified seller conversations',
    replies: ['Yes, we need more seller leads. Thursday works.', 'How is this different from Zillow Premier Agent?', 'Send over a case study first.'],
  },
  agency: {
    id: 'agency', label: 'Marketing Agencies', source: 'Clutch & LinkedIn', targets: 'agency owners scaling retainers',
    titles: ['Founder', 'Managing Partner', 'Head of Growth'],
    companies: ['Northbeam Studio', 'Paper Planes', 'Tidal Creative', 'Moonlight Media', 'Brightside Co.'],
    signals: ['posting 3 account-manager roles', 'announcing a new retainer', 'rebranding their site'],
    deal: 4000, hook: 'book retainer-ready prospects without hiring a sales team',
    replies: ['We have capacity for 3 more clients, let us talk.', 'What does onboarding look like?', 'Budget is locked until January.'],
  },
  clinic: {
    id: 'clinic', label: 'Medical Clinics', source: 'Google Maps & NPI registry', targets: 'clinic managers expanding',
    titles: ['Practice Manager', 'Medical Director', 'Clinic Owner'],
    companies: ['Willow Health', 'Clearwater Family Care', 'Meridian Dental', 'Cedar Point Clinic', 'Bright Smiles Group'],
    signals: ['opening a second location', 'hiring 2 front-desk coordinators', 'adding telehealth'],
    deal: 6000, hook: 'fill new-patient appointments without more front-desk hours',
    replies: ['We are opening in March and need patients. Call me.', 'Is this HIPAA compliant?', 'Please email details to our office manager.'],
  },
};

export const NICHE_LIST = Object.values(NICHES);

/* ------------------------------ Lead helpers ------------------------------ */

const FIRST = ['Sarah', 'Marcus', 'Priya', 'Daniel', 'Elena', 'Jamal', 'Mei', 'Tom', 'Aisha', 'Luca', 'Nora', 'Diego'];
const LAST = ['Chen', 'Okafor', 'Patel', 'Novak', 'Reyes', 'Kim', 'Haddad', 'Larsen', 'Silva', 'Brooks', 'Moreau', 'Tanaka'];

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const randInt = (a: number, b: number) => Math.floor(rand(a, b + 1));
export const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

export interface Lead {
  first: string; last: string; name: string; title: string; company: string;
  email: string; signal: string; employees: number; intent: number;
}

export function makeLead(n: Niche): Lead {
  const first = pick(FIRST);
  const last = pick(LAST);
  const company = pick(n.companies);
  const domain = company.toLowerCase().replace(/[^a-z0-9]+/g, '') + '.com';
  return {
    first, last, name: `${first} ${last}`, title: pick(n.titles), company,
    email: `${first}.${last}@${domain}`.toLowerCase(), signal: pick(n.signals),
    employees: randInt(12, 240), intent: Math.round(rand(0.62, 0.97) * 100) / 100,
  };
}

export const fmtK = (n: number) => `$${n / 1000}k`;

/* ------------------------------ KPI constants ----------------------------- */

export const SEED_KPIS = { scraped: 1284, qualified: 392, sent: 806, meetings: 11, pipeline: 165000 };
/** Est. pipeline value per booked meeting = monthly deal x 12 x this close-weight. Edit freely. */
export const PIPELINE_WEIGHT = 0.25;

/* --------------------------- Scripted choreography ------------------------ */

export type EventKey =
  | 'scrape' | 'packetScoutNova' | 'enrich' | 'qualify' | 'packetNovaBlaze'
  | 'draft' | 'send' | 'followup' | 'reply' | 'bookDecide' | 'book';

export interface StepCtx { found: number; score: number; valid: number; booked: boolean; niche: Niche }

export interface StepDef {
  station: StationId;
  vis: VisualState;
  dur: number; // seconds at 1x, per step
  chance?: number; // probability the step runs (otherwise skipped)
  task: (c: StepCtx) => string;
  bubbles: { at: number; text: (c: StepCtx) => string }[];
  start?: EventKey;
  end?: EventKey;
}

export const SCRIPTS: Record<AgentId, StepDef[]> = {
  scout: [
    {
      station: 'server', vis: 'type', dur: 7,
      task: (c) => `Extracting buying signals from ${c.niche.source}`,
      bubbles: [
        { at: 0.3, text: (c) => `Scraping ${c.niche.source}...` },
        { at: 4.2, text: (c) => `Found ${c.found} ${c.niche.targets}` },
      ],
      end: 'scrape',
    },
    {
      station: 'analyst', vis: 'handoff', dur: 2.6,
      task: () => 'Handing the raw batch to the analyst',
      bubbles: [{ at: 0.2, text: () => 'Passing raw batch → Analyst' }],
      start: 'packetScoutNova',
    },
  ],
  nova: [
    {
      station: 'research', vis: 'type', dur: 6.5,
      task: () => 'Verifying emails and enriching firmographics',
      bubbles: [{ at: 0.3, text: (c) => `Verifying work emails (${c.valid}% valid)` }],
      end: 'enrich',
    },
    {
      station: 'whiteboard', vis: 'point', dur: 4,
      task: () => 'Scoring leads against the ideal customer profile',
      bubbles: [{ at: 0.3, text: (c) => `Scoring ICP fit: ${c.score}/100 🔥` }],
      end: 'qualify',
    },
    {
      station: 'handoffComms', vis: 'handoff', dur: 2.4,
      task: () => 'Delivering qualified leads to outreach and closing',
      bubbles: [{ at: 0.2, text: () => 'Qualified lead → Closer' }],
      start: 'packetNovaBlaze',
    },
  ],
  blaze: [
    {
      station: 'comms', vis: 'type', dur: 6.5,
      task: () => 'Drafting a hyper-personalized icebreaker',
      bubbles: [{ at: 0.3, text: () => 'Writing custom icebreaker...' }],
      end: 'draft',
    },
    {
      station: 'comms', vis: 'type', dur: 3,
      task: () => 'Sending the multi-channel sequence',
      bubbles: [{ at: 0.2, text: () => 'Sent personalized email + DM' }],
      end: 'send',
    },
    {
      station: 'coffee', vis: 'coffee', dur: 3.8, chance: 0.6,
      task: () => 'Espresso break',
      bubbles: [{ at: 0.3, text: () => 'Espresso time ☕' }],
    },
    {
      station: 'comms', vis: 'type', dur: 3,
      task: () => 'Monitoring the follow-up cadence',
      bubbles: [{ at: 0.3, text: () => 'Follow-up sequence active' }],
      end: 'followup',
    },
  ],
  ace: [
    {
      station: 'inbox', vis: 'type', dur: 6,
      task: () => 'Triaging inbound replies',
      bubbles: [
        { at: 0.3, text: () => 'Positive reply detected! 🎉' },
        { at: 3.4, text: () => 'Handling objection automatically' },
      ],
      end: 'reply',
    },
    {
      station: 'revenue', vis: 'celebrate', dur: 3.6,
      task: (c) => (c.booked ? 'Booking the discovery call' : 'Logging the reply in the CRM'),
      bubbles: [
        {
          at: 0.3,
          text: (c) => (c.booked ? `BOOKED: Demo Call (${fmtK(c.niche.deal)}/mo deal)` : 'Reply logged → nurture sequence'),
        },
      ],
      start: 'bookDecide',
      end: 'book',
    },
  ],
};

/* ------------------------------ Visual labels ----------------------------- */

export const VIS_LABEL: Record<VisualState, string> = {
  idle: 'Idle', walk: 'Walking', type: 'Working', handoff: 'Handing off',
  celebrate: 'Celebrating', coffee: 'On a coffee break', point: 'Reviewing',
};
