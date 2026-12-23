// THIS OR THAT — rapid simultaneous choices. Agree = +2 each. Disagree = chaos.
import { CONTENT } from '../../content/index.js';
import { pickFresh } from '../helpers.js';

const ITEMS_PER_ROUND = 5;
const CHOOSE_MS = 15000;
const REVEAL_MS = 3000;

function startItem(room, round, ctx) {
  round.data.sub = {};
  ctx.setStep(room, round, 'choose', CHOOSE_MS);
}

function reveal(room, round, ctx) {
  const d = round.data;
  const [p1, p2] = room.players.map((p) => p.pid);
  const choices = { ...d.sub };
  const agreed = choices[p1] === choices[p2];
  if (agreed) {
    ctx.addScore(room, round, p1, 2);
    ctx.addScore(room, round, p2, 2);
  }
  d.results.push(agreed);
  d.choices = choices;
  d.agreed = agreed;
  ctx.setStep(room, round, 'reveal', REVEAL_MS);
}

export default {
  id: 'thisOrThat',
  name: 'هذا أو ذاك',
  emoji: '⚡',
  tagline: 'حدسك ضد حدسه.',
  description: 'اختيارات سريعة جداً. إذا اتفقتما تربحان معاً — وإذا اختلفتما تكتشفان أمراً مقلقاً.' ,

  create(room, round, ctx) {
    round.data.items = pickFresh(room, 'thisOrThat', CONTENT.thisOrThat, ITEMS_PER_ROUND);
    round.data.idx = 0;
    round.data.results = [];
    startItem(room, round, ctx);
  },

  action(room, round, pid, action, ctx) {
    const d = round.data;
    if (round.step === 'choose' && action.type === 'choose') {
      if (!room.players.some((p) => p.pid === pid)) return false;
      if (d.sub[pid] !== undefined) return false;
      if (action.choice !== 'a' && action.choice !== 'b') return false;
      d.sub[pid] = action.choice;
      if (Object.keys(d.sub).length >= 2) reveal(room, round, ctx);
      return true;
    }
    return false;
  },

  timeout(room, round, ctx) {
    const d = round.data;
    if (round.step === 'choose') {
      for (const p of room.players) {
        if (d.sub[p.pid] === undefined) d.sub[p.pid] = Math.random() < 0.5 ? 'a' : 'b';
      }
      reveal(room, round, ctx);
    } else if (round.step === 'reveal') {
      d.idx += 1;
      if (d.idx >= d.items.length) {
        const agreed = d.results.filter(Boolean).length;
        ctx.summary(room, round, `Agreed on ${agreed} of ${d.items.length} — ${agreed >= 4 ? 'suspiciously in sync 🫂' : agreed <= 1 ? 'complete opposites 💥' : 'chaotic balance ⚖️'}`);
      } else {
        startItem(room, round, ctx);
      }
    } else {
      ctx.summary(room, round);
    }
  },

  view(room, round, pid) {
    const d = round.data;
    const item = d.items[Math.min(d.idx, d.items.length - 1)];
    const base = {
      kind: 'thisOrThat',
      step: round.step,
      itemIndex: d.idx,
      totalItems: d.items.length,
      item: { a: item.a, b: item.b },
      agreedSoFar: d.results.filter(Boolean).length,
    };
    if (round.step === 'choose') {
      const submitted = {};
      for (const p of room.players) submitted[p.pid] = d.sub[p.pid] !== undefined;
      return { ...base, myChoice: d.sub[pid] ?? null, submitted };
    }
    return { ...base, choices: d.choices, agreed: d.agreed, submitted: { [room.players[0].pid]: true, [room.players[1].pid]: true } };
  },
};
