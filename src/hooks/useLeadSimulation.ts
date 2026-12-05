import { useSyncExternalStore } from 'react';
import {
  AGENT_IDS, AGENTS, NICHES, PIPELINE_WEIGHT, SCRIPTS, SEED_KPIS, STATIONS,
  findPath, makeLead, pick, rand, randInt,
  type AgentId, type EventKey, type Niche, type NicheId, type StationId, type StepCtx, type VisualState,
} from '../data/simulation';

/* ------------------------------- Public types ----------------------------- */

export interface Kpis { scraped: number; qualified: number; sent: number; meetings: number; pipeline: number }
export interface FeedItem { id: number; time: string; agent: AgentId | 'system'; text: string }
export interface AgentView {
  id: AgentId; task: string; vis: VisualState; bubble: string | null; terminal: string[];
  tasksDone: number; avgCycle: number; accuracy: number; throughput: number;
}
export interface FocusState {
  mode: 'overview' | 'follow' | 'pipeline' | 'station' | 'free';
  agentId?: AgentId; stationId?: StationId; v: number;
}
export interface SimSnapshot {
  kpis: Kpis; feed: FeedItem[]; agents: Record<AgentId, AgentView>;
  speed: 0 | 1 | 3; niche: NicheId; selected: AgentId | null; focus: FocusState;
  surgeLeft: number; lastScore: number; lastCompany: string; bookedDays: number[]; feedOpen: boolean;
}
export interface Packet {
  id: number; from: [number, number, number]; to: [number, number, number];
  t: number; dur: number; color: string;
}

interface Runtime {
  id: AgentId; x: number; z: number; yaw: number; yawTarget: number; vis: VisualState;
  path: [number, number][]; step: number; phase: 'idle' | 'move' | 'act'; t: number; dur: number;
  fired: number[]; ctx: StepCtx; bubble: string | null; bubbleT: number; task: string;
  terminal: string[]; tasksDone: number; cycles: number; cycleStart: number; cycleTotal: number;
  forceBook: boolean;
}

/* -------------------------------- Constants ------------------------------- */

const WALK_SPEED = 2.2; // units / second
const BUBBLE_TTL = 3.4;
const SURGE_LEN = 15; // sim seconds
const SURGE_AGENT_MUL = 2; // agents work + walk 2x during a surge
const CAL_CELLS = 14;

const lerpAngle = (a: number, b: number, k: number) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
};

/* --------------------------------- Engine --------------------------------- */

class SimEngine {
  runtimes = {} as Record<AgentId, Runtime>;
  packets: Packet[] = [];
  active: Partial<Record<StationId, boolean>> = {};
  animT = 0;
  simTime = 0;

  private clockSec = 14 * 3600 + 2 * 60;
  private speed: 0 | 1 | 3 = 1;
  private niche: Niche = NICHES.saas;
  private surgeLeft = 0;
  private surgeElapsed = 0;
  private timeline: { at: number; fn: () => void }[] = [];
  private kpis: Kpis = { ...SEED_KPIS };
  private feed: FeedItem[] = [];
  private feedId = 0;
  private packetId = 0;
  private selected: AgentId | null = null;
  private focus: FocusState = { mode: 'overview', v: 0 };
  private feedOpen = true;
  private lastScore = 92;
  private lastCompany = 'FlowStack';
  private bookedDays: number[] = [0, 1, 3, 4, 7, 8, 10];
  private dirty = false;
  private pubAcc = 0;
  private listeners = new Set<() => void>();
  snapshot!: SimSnapshot;

  constructor() {
    AGENT_IDS.forEach((id) => {
      const first = SCRIPTS[id][0];
      const st = STATIONS[first.station];
      this.runtimes[id] = {
        id, x: st.x, z: st.z, yaw: st.yaw, yawTarget: st.yaw, vis: 'idle', path: [], step: 0,
        phase: 'idle', t: 0, dur: 0, fired: [],
        ctx: { found: 12, score: 90, valid: 98, booked: false, niche: this.niche },
        bubble: null, bubbleT: 0, task: 'Starting shift', terminal: [`$ ${id} --boot`, 'ready'],
        tasksDone: 0, cycles: 0, cycleStart: 0, cycleTotal: 0, forceBook: false,
      };
    });
    this.pushFeed('system', 'Office online. 4 agents on shift.');
    this.pushFeed('ace', 'Ace booked a discovery call with Priya Patel, VP Sales @ Beamly');
    this.pushFeed('nova', 'Nova qualified 19 leads, best fit Stackwise (94/100)');
    AGENT_IDS.forEach((id) => this.beginStep(this.runtimes[id]));
    this.publish();
  }

  /* ----------------------------- React bindings ---------------------------- */

  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => { this.listeners.delete(l); };
  };
  getSnapshot = () => this.snapshot;

  /* -------------------------------- Actions -------------------------------- */

  actions = {
    setSpeed: (s: 0 | 1 | 3) => { this.speed = s; this.publish(); },
    setNiche: (id: NicheId) => {
      this.niche = NICHES[id];
      this.pushFeed('system', `Niche switched to ${this.niche.label}. New leads will match this market.`);
      this.publish();
    },
    triggerSurge: () => this.startSurge(),
    selectAgent: (id: AgentId | null) => this.select(id),
    cycleFollow: () => {
      const i = this.selected ? AGENT_IDS.indexOf(this.selected) : -1;
      this.select(AGENT_IDS[(i + 1) % AGENT_IDS.length]);
    },
    focusPreset: (mode: 'overview' | 'pipeline') => {
      this.focus = { mode, v: this.focus.v + 1 };
      this.publish();
    },
    focusStation: (id: StationId) => {
      this.focus = { mode: 'station', stationId: id, v: this.focus.v + 1 };
      this.publish();
    },
    toggleFeed: () => { this.feedOpen = !this.feedOpen; this.publish(); },
  };

  private select(id: AgentId | null) {
    this.selected = id;
    if (id) this.focus = { mode: 'follow', agentId: id, v: this.focus.v + 1 };
    else if (this.focus.mode === 'follow') this.focus = { mode: 'free', v: this.focus.v + 1 };
    this.publish();
  }

  /* ---------------------------------- Tick --------------------------------- */

  tick(dtReal: number) {
    if (this.speed === 0) return;
    const dt = dtReal * this.speed;
    this.simTime += dt;
    this.clockSec += dt * 20;
    this.animT += dtReal * Math.min(this.speed, 1.6) * (this.surgeLeft > 0 ? 1.4 : 1);

    if (this.surgeLeft > 0) {
      this.surgeElapsed += dt;
      this.surgeLeft -= dt;
      const due = this.timeline.filter((e) => e.at <= this.surgeElapsed);
      this.timeline = this.timeline.filter((e) => e.at > this.surgeElapsed);
      due.forEach((e) => e.fn());
      if (this.surgeLeft <= 0) {
        this.surgeLeft = 0;
        this.timeline = [];
        this.pushFeed('system', 'Lead surge complete. Agents back to normal pace.');
      }
      this.dirty = true;
    }

    // packets
    const pdt = dt * (this.surgeLeft > 0 ? 1.5 : 1);
    this.packets.forEach((p) => (p.t += pdt));
    this.packets = this.packets.filter((p) => p.t < p.dur);

    const mul = this.surgeLeft > 0 ? SURGE_AGENT_MUL : 1;
    this.active = {};
    AGENT_IDS.forEach((id) => this.updateAgent(this.runtimes[id], dt * mul));

    this.pubAcc += dtReal;
    if ((this.dirty && this.pubAcc > 0.12) || this.pubAcc > 0.3) this.publish();
  }

  /* --------------------------------- Agents -------------------------------- */

  private updateAgent(rt: Runtime, dt: number) {
    if (rt.bubbleT > 0) {
      rt.bubbleT -= dt;
      if (rt.bubbleT <= 0) { rt.bubble = null; this.dirty = true; }
    }
    const turn = Math.min(1, dt * 12);

    if (rt.phase === 'move') {
      let remaining = WALK_SPEED * dt;
      while (remaining > 0 && rt.path.length) {
        const [tx, tz] = rt.path[0];
        const dx = tx - rt.x;
        const dz = tz - rt.z;
        const d = Math.hypot(dx, dz);
        if (d <= remaining) {
          rt.x = tx; rt.z = tz; remaining -= d; rt.path.shift();
        } else {
          rt.x += (dx / d) * remaining; rt.z += (dz / d) * remaining;
          rt.yawTarget = Math.atan2(dx, dz);
          remaining = 0;
        }
      }
      rt.yaw = lerpAngle(rt.yaw, rt.yawTarget, turn);
      if (!rt.path.length) this.beginAct(rt);
    } else if (rt.phase === 'act') {
      const step = SCRIPTS[rt.id][rt.step];
      this.active[step.station] = true;
      rt.t += dt;
      rt.yaw = lerpAngle(rt.yaw, rt.yawTarget, turn);
      step.bubbles.forEach((b, i) => {
        if (!rt.fired.includes(i) && rt.t >= b.at) {
          rt.fired.push(i);
          rt.bubble = b.text(rt.ctx);
          rt.bubbleT = BUBBLE_TTL;
          this.dirty = true;
        }
      });
      if (rt.t >= rt.dur) this.endStep(rt);
    }
  }

  private beginStep(rt: Runtime, depth = 0) {
    const steps = SCRIPTS[rt.id];
    const step = steps[rt.step];
    if (step.chance !== undefined && Math.random() > step.chance && depth < steps.length) {
      rt.step = (rt.step + 1) % steps.length;
      return this.beginStep(rt, depth + 1);
    }
    if (rt.step === 0) rt.cycleStart = this.simTime;
    rt.ctx = {
      found: randInt(9, 19), score: randInt(84, 97), valid: randInt(95, 99),
      booked: false, niche: this.niche,
    };
    rt.path = findPath(rt.x, rt.z, step.station);
    rt.phase = 'move';
    rt.vis = 'walk';
    rt.task = `Walking to the ${STATIONS[step.station].label.toLowerCase()}`;
    this.dirty = true;
    if (!rt.path.length) this.beginAct(rt);
  }

  private beginAct(rt: Runtime) {
    const step = SCRIPTS[rt.id][rt.step];
    rt.phase = 'act';
    rt.t = 0;
    rt.dur = step.dur;
    rt.fired = [];
    rt.vis = step.vis;
    rt.yawTarget = STATIONS[step.station].yaw;
    if (step.start) this.fire(step.start, rt);
    rt.task = step.task(rt.ctx);
    this.dirty = true;
  }

  private endStep(rt: Runtime) {
    const steps = SCRIPTS[rt.id];
    const step = steps[rt.step];
    if (step.end) { this.fire(step.end, rt); rt.tasksDone += 1; }
    rt.step = (rt.step + 1) % steps.length;
    if (rt.step === 0) { rt.cycles += 1; rt.cycleTotal += this.simTime - rt.cycleStart; }
    this.beginStep(rt);
  }

  /* --------------------------------- Events -------------------------------- */

  private fire(key: EventKey, rt: Runtime) {
    const n = this.niche;
    const surge = this.surgeLeft > 0 ? 1.6 : 1;
    const a = AGENTS[rt.id];
    switch (key) {
      case 'scrape': {
        const count = Math.round(randInt(38, 64) * surge);
        this.kpis.scraped += count;
        const lead = makeLead(n);
        this.term(rt, `$ scout --scrape "${n.source}"`,
          JSON.stringify({ source: n.source, company: lead.company, employees: lead.employees, signal: lead.signal, intent: lead.intent }),
          `# batch complete: ${count} companies queued`);
        this.pushFeed('scout', `Scout scraped ${count} ${n.targets} from ${n.source}`);
        break;
      }
      case 'packetScoutNova':
        this.spawn('analyst', 'research', a.color);
        this.term(rt, '$ scout --handoff nova', '# raw batch transferred');
        break;
      case 'enrich': {
        const lead = makeLead(n);
        this.term(rt, '$ nova --enrich --verify-email',
          JSON.stringify({ email: lead.email, valid: true, title: lead.title, company: lead.company, employees: lead.employees }),
          `# ${rt.ctx.valid}% of work emails verified`);
        this.pushFeed('nova', `Nova verified ${randInt(30, 48)} work emails (${rt.ctx.valid}% valid)`);
        break;
      }
      case 'qualify': {
        const q = Math.round(randInt(12, 22) * surge);
        const lead = makeLead(n);
        this.kpis.qualified += q;
        this.lastScore = rt.ctx.score;
        this.lastCompany = lead.company;
        this.term(rt, '$ nova --score --icp',
          JSON.stringify({ lead: lead.name, company: lead.company, icp_score: rt.ctx.score, tier: rt.ctx.score > 90 ? 'A' : 'B' }),
          `# ${q} leads cleared the 80+ threshold`);
        this.pushFeed('nova', `Nova qualified ${q} leads, best fit ${lead.company} (${rt.ctx.score}/100)`);
        break;
      }
      case 'packetNovaBlaze':
        this.spawn('handoffComms', 'comms', a.color);
        this.term(rt, '$ nova --handoff outreach', '# qualified leads delivered');
        break;
      case 'draft': {
        const lead = makeLead(n);
        this.term(rt, `$ blaze --draft ${lead.first.toLowerCase()}`,
          `Subject: quick idea for ${lead.company}`,
          `Hi ${lead.first}, saw ${lead.company} is ${lead.signal}.`,
          `We help teams like yours ${n.hook}.`,
          'Worth a 15-min look this week?');
        this.pushFeed('blaze', `Blaze drafted ${randInt(14, 26)} hyper-personalized openers`);
        break;
      }
      case 'send': {
        const count = Math.round(randInt(14, 26) * surge);
        this.kpis.sent += count;
        this.spawn('comms', 'inbox', a.color);
        this.term(rt, '$ blaze --send --channels email,linkedin',
          JSON.stringify({ sent: count, channels: ['email', 'linkedin_dm'], status: 'delivered' }));
        this.pushFeed('blaze', `Blaze sent ${count} personalized emails and LinkedIn DMs`);
        break;
      }
      case 'followup':
        this.term(rt, '$ blaze --sequence status', JSON.stringify({ step: 'follow-up', next: 'day 3', active: randInt(40, 120) }));
        this.pushFeed('blaze', 'Blaze queued follow-ups for day 3 and day 7');
        break;
      case 'reply': {
        const lead = makeLead(n);
        this.term(rt, '$ ace --inbox --triage',
          JSON.stringify({ from: lead.email, reply: pick(n.replies), sentiment: 'positive', action: 'book_call' }));
        this.pushFeed('ace', `Ace flagged a positive reply from ${lead.name}, ${lead.title} @ ${lead.company}`);
        break;
      }
      case 'bookDecide':
        rt.ctx.booked = rt.forceBook || Math.random() < 0.5;
        rt.forceBook = false;
        rt.vis = rt.ctx.booked ? 'celebrate' : 'point';
        break;
      case 'book': {
        if (!rt.ctx.booked) {
          this.term(rt, '$ ace --crm log', '# reply parked in nurture sequence');
          break;
        }
        const lead = makeLead(n);
        this.kpis.meetings += 1;
        this.kpis.pipeline += Math.round(n.deal * 12 * PIPELINE_WEIGHT);
        this.bookedDays.push(this.bookedDays.length % CAL_CELLS);
        if (this.bookedDays.length > CAL_CELLS) this.bookedDays = this.bookedDays.slice(-CAL_CELLS);
        this.term(rt, '$ ace --calendar book',
          JSON.stringify({ attendee: lead.name, company: lead.company, slot: 'Thu 2:30pm', value_mrr: n.deal, status: 'confirmed' }));
        this.pushFeed('ace', `Ace booked a discovery call with ${lead.name}, ${lead.title} @ ${lead.company}`);
        break;
      }
    }
    this.dirty = true;
  }

  /* --------------------------------- Surge --------------------------------- */

  private startSurge() {
    if (this.surgeLeft > 0) return;
    this.surgeLeft = SURGE_LEN;
    this.surgeElapsed = 0;
    this.pushFeed('system', 'Lead surge triggered. All agents at 2x throughput.');
    AGENT_IDS.forEach((id) => { const rt = this.runtimes[id]; rt.bubble = '⚡ Surge mode!'; rt.bubbleT = 2.5; });
    const c = (id: AgentId) => AGENTS[id].color;
    const burst = (from: StationId, to: StationId, id: AgentId) => () => this.spawn(from, to, c(id), 1.3);
    this.timeline = [
      { at: 0.3, fn: burst('analyst', 'research', 'scout') },
      { at: 0.9, fn: burst('analyst', 'research', 'scout') },
      { at: 1.5, fn: () => {
        this.kpis.scraped += 140;
        this.pushFeed('scout', 'Scout pulled 140 fresh signals in one sweep');
        this.spawn('analyst', 'research', c('scout'), 1.3);
      } },
      { at: 2.1, fn: burst('analyst', 'research', 'scout') },
      { at: 3.0, fn: () => {
        this.kpis.qualified += 26;
        this.pushFeed('nova', 'Nova fast-tracked 26 high-intent leads');
        this.spawn('handoffComms', 'comms', c('nova'), 1.3);
        this.spawn('handoffComms', 'comms', c('nova'), 1.3);
      } },
      { at: 4.2, fn: () => {
        this.kpis.sent += 64;
        this.pushFeed('blaze', 'Blaze launched 64 personalized sequences');
        this.spawn('comms', 'inbox', c('blaze'), 1.5);
        this.spawn('comms', 'inbox', c('blaze'), 1.5);
      } },
      { at: 5.0, fn: () => {
        const ace = this.runtimes.ace;
        ace.forceBook = true;
        ace.step = 0;
        this.beginStep(ace);
      } },
    ];
    this.publish();
  }

  /* --------------------------------- Helpers ------------------------------- */

  private spawn(from: StationId, to: StationId, color: string, dur = 1.7) {
    const a = STATIONS[from];
    const b = STATIONS[to];
    this.packets.push({
      id: this.packetId++, from: [a.x, 1.5, a.z], to: [b.x, 1.5, b.z], t: 0, dur, color,
    });
    if (this.packets.length > 24) this.packets.shift();
  }

  private term(rt: Runtime, ...lines: string[]) {
    rt.terminal.push(...lines);
    if (rt.terminal.length > 40) rt.terminal.splice(0, rt.terminal.length - 40);
  }

  private stamp() {
    const h = Math.floor(this.clockSec / 3600) % 24;
    const m = Math.floor(this.clockSec / 60) % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  private pushFeed(agent: FeedItem['agent'], text: string) {
    this.feed.unshift({ id: this.feedId++, time: this.stamp(), agent, text });
    if (this.feed.length > 40) this.feed.pop();
    this.dirty = true;
  }

  private publish() {
    this.dirty = false;
    this.pubAcc = 0;
    const agents = {} as Record<AgentId, AgentView>;
    AGENT_IDS.forEach((id) => {
      const rt = this.runtimes[id];
      agents[id] = {
        id, task: rt.task, vis: rt.vis, bubble: rt.bubble, terminal: rt.terminal.slice(-14),
        tasksDone: rt.tasksDone,
        avgCycle: rt.cycles ? rt.cycleTotal / rt.cycles : 0,
        accuracy: Math.min(99.9, AGENTS[id].baselineAccuracy + ((rt.tasksDone * 7) % 10) / 20),
        throughput: this.simTime > 5 ? rt.tasksDone / (this.simTime / 60) : 0,
      };
    });
    this.snapshot = {
      kpis: { ...this.kpis }, feed: [...this.feed], agents, speed: this.speed, niche: this.niche.id,
      selected: this.selected, focus: this.focus, surgeLeft: this.surgeLeft,
      lastScore: this.lastScore, lastCompany: this.lastCompany, bookedDays: [...this.bookedDays],
      feedOpen: this.feedOpen,
    };
    this.listeners.forEach((l) => l());
  }
}

export const engine = new SimEngine();

/** React hook: live snapshot (updates ~4-8x per second) + stable action creators. */
export function useLeadSimulation() {
  const snap = useSyncExternalStore(engine.subscribe, engine.getSnapshot);
  return { ...snap, actions: engine.actions };
}
