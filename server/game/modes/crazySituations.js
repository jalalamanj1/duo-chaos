// CRAZY SITUATIONS — both players independently pick a reaction to an absurd scenario.
import { CONTENT } from '../../content/index.js';
import { pickFresh, pickIndex } from '../helpers.js';

const SCENARIOS_PER_ROUND = 2;
const CHOOSE_MS = 22000;
const REVEAL_MS = 9000;

function startScenario(room, round, ctx) {
  round.data.sub = {};
  round.data.idx = round.data.idx ?? 0;
  ctx.setStep(room, round, 'choose', CHOOSE_MS);
}

function reveal(room, round, ctx) {
  const d = round.data;
  const [p1, p2] = room.players.map((p) => p.pid);
  const picks = { ...d.sub };
  const agreed = picks[p1] === picks[p2];
  if (agreed) {
    ctx.addScore(room, round, p1, 2);
    ctx.addScore(room, round, p2, 2);
  }
  d.picks = picks;
  d.agreed = agreed;
  d.results.push(agreed);
  ctx.setStep(room, round, 'reveal', REVEAL_MS);
}

export default {
  id: 'crazySituations',
  name: 'مواقف مجنونة',
  emoji: '🌀',
  tagline: 'ماذا ستفعل لو...؟',
  description: 'سيناريوهات عبثية تسقط من السماء. تختاران سراً، ثم تكتشفان مدى تشابهكما.' ,

  create(room, round, ctx) {
    round.data.items = pickFresh(room, 'crazySituations', CONTENT.crazySituations, SCENARIOS_PER_ROUND);
    round.data.idx = 0;
    round.data.results = [];
    startScenario(room, round, ctx);
  },

  action(room, round, pid, action, ctx) {
    const d = round.data;
    if (round.step === 'choose' && action.type === 'choose') {
      const item = d.items[d.idx];
      if (!item) return false;
      const count = item.options.length;
      if (!room.players.some((p) => p.pid === pid)) return false;
      if (d.sub[pid] !== undefined) return false;
      if (!Number.isInteger(action.pick) || action.pick < 0 || action.pick >= count) return false;
      d.sub[pid] = action.pick;
      if (Object.keys(d.sub).length >= 2) reveal(room, round, ctx);
      return true;
    }
    return false;
  },

  timeout(room, round, ctx) {
    const d = round.data;
    if (round.step === 'choose') {
      const item = d.items[d.idx];
      if (!item) {
        const agreed = (d.results || []).filter(Boolean).length;
        ctx.summary(room, round, agreed === 0 ? 'ولا موقف واحد اتفقتوا فيه.' : `اتفقتوا في ${agreed} من ${d.items.length} مواقف.`);
        return;
      }
      const count = item.options.length;
      for (const p of room.players) {
        if (d.sub[p.pid] === undefined) d.sub[p.pid] = pickIndex(count);
      }
      reveal(room, round, ctx);
    } else if (round.step === 'reveal') {
      d.idx += 1;
      if (d.idx >= d.items.length) {
        const agreed = d.results.filter(Boolean).length;
        ctx.summary(room, round, `Same brain on ${agreed} of ${d.items.length} scenarios — ${agreed === 0 ? 'you two are built different 🧬' : agreed === 2 ? 'certified chaos twins 👯' : 'one shared braincell 🧠'}`);
      } else {
        startScenario(room, round, ctx);
      }
    } else {
      ctx.summary(room, round);
    }
  },

  view(room, round, pid) {
    const d = round.data;
    const item = d.items[Math.min(d.idx, d.items.length - 1)];
    const base = {
      kind: 'crazySituations',
      step: round.step,
      scenarioIndex: d.idx,
      totalScenarios: d.items.length,
      scenario: item.scenario,
      options: item.options,
    };
    if (round.step === 'choose') {
      const submitted = {};
      for (const p of room.players) submitted[p.pid] = d.sub[p.pid] !== undefined;
      return { ...base, myPick: d.sub[pid] ?? null, submitted };
    }
    return { ...base, picks: d.picks, agreed: d.agreed };
  },
};
