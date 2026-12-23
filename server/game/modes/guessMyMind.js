// GUESS MY MIND — the Dreamer secretly picks what THEY would do, the Mind Reader predicts it.
import { CONTENT } from '../../content/index.js';
import { pickFresh, pickIndex, otherPid } from '../helpers.js';

const QUESTIONS_PER_ROUND = 2;
const CHOOSE_MS = 15000;
const REVEAL_MS = 3000;

function startQuestion(room, round, ctx) {
  const d = round.data;
  const [p1, p2] = room.players.map((p) => p.pid);
  const dreamerPid = d.idx % 2 === 0 ? p1 : p2;
  const readerPid = otherPid(room, dreamerPid);
  const item = d.items[d.idx];
  d.current = { dreamerPid, readerPid, scenario: item.scenario, options: item.options };
  d.sub = {};
  ctx.setStep(room, round, 'choose', CHOOSE_MS);
}

function reveal(room, round, ctx) {
  const d = round.data;
  const { dreamerPid, readerPid } = d.current;
  const picks = { [dreamerPid]: d.sub[dreamerPid], [readerPid]: d.sub[readerPid] };
  const matched = picks[dreamerPid] === picks[readerPid];
  // Nailed it: reader +2. Missed: the Dreamer earns +1 for being gloriously unpredictable.
  if (matched) ctx.addScore(room, round, readerPid, 2);
  else ctx.addScore(room, round, dreamerPid, 1);
  d.picks = picks;
  d.matched = matched;
  d.results.push(matched);
  ctx.setStep(room, round, 'reveal', REVEAL_MS);
}

export default {
  id: 'guessMyMind',
  name: 'خمن ما في بالي',
  emoji: '🧠',
  tagline: 'اختيار سري... وكشف متزامن.',
  description: 'أحدكما يختار سراً ما سيفعله، والآخر يحاول قراءة أفكاره. الكشف يكون معاً.' ,

  create(room, round, ctx) {
    round.data.items = pickFresh(room, 'guessMyMind', CONTENT.guessMyMind, QUESTIONS_PER_ROUND);
    round.data.idx = 0;
    round.data.results = [];
    startQuestion(room, round, ctx);
  },

  action(room, round, pid, action, ctx) {
    const d = round.data;
    if (round.step === 'choose' && action.type === 'choose') {
      const { dreamerPid, readerPid, options } = d.current;
      if (pid !== dreamerPid && pid !== readerPid) return false;
      if (d.sub[pid] !== undefined) return false;
      if (!Number.isInteger(action.pick) || action.pick < 0 || action.pick >= options.length) return false;
      d.sub[pid] = action.pick;
      if (d.sub[dreamerPid] !== undefined && d.sub[readerPid] !== undefined) reveal(room, round, ctx);
      return true;
    }
    return false;
  },

  timeout(room, round, ctx) {
    const d = round.data;
    if (round.step === 'choose') {
      const { dreamerPid, readerPid, options } = d.current;
      if (d.sub[dreamerPid] === undefined) d.sub[dreamerPid] = pickIndex(options.length);
      if (d.sub[readerPid] === undefined) d.sub[readerPid] = pickIndex(options.length);
      reveal(room, round, ctx);
    } else if (round.step === 'reveal') {
      d.idx += 1;
      if (d.idx >= d.items.length) {
        const hits = d.results.filter(Boolean).length;
        ctx.summary(room, round, `Mind reads: ${hits} of ${d.items.length} — ${hits === 2 ? 'certified mind reader 🥇' : hits === 1 ? 'part-time psychic 🔮' : 'total mystery to each other 🕵️'}`);
      } else {
        startQuestion(room, round, ctx);
      }
    } else {
      ctx.summary(room, round);
    }
  },

  view(room, round, pid) {
    const d = round.data;
    const cur = d.current;
    const base = {
      kind: 'guessMyMind',
      step: round.step,
      dreamerPid: cur.dreamerPid,
      readerPid: cur.readerPid,
      scenario: cur.scenario,
      options: cur.options,
      questionIndex: d.idx,
      totalQuestions: d.items.length,
      myRole: pid === cur.dreamerPid ? 'dreamer' : 'reader',
    };
    if (round.step === 'choose') {
      const submitted = {};
      for (const p of room.players) submitted[p.pid] = d.sub[p.pid] !== undefined;
      return { ...base, myPick: d.sub[pid] ?? null, submitted };
    }
    return { ...base, picks: d.picks, matched: d.matched };
  },
};
