// WHO KNOWS WHO? — one friend answers about themselves, the other predicts. Roles swap each question.
import { CONTENT } from '../../content/index.js';
import { pickFresh, pickIndex, fillName, otherPid } from '../helpers.js';

const QUESTIONS_PER_ROUND = 2;
const ANSWER_MS = 30000;
const REVEAL_MS = 9500;

function startQuestion(room, round, ctx) {
  const d = round.data;
  const [p1, p2] = room.players.map((p) => p.pid);
  const subjectPid = d.idx % 2 === 0 ? p1 : p2;
  const predictorPid = otherPid(room, subjectPid);
  const item = d.items[d.idx];
  const subject = room.players.find((p) => p.pid === subjectPid);
  d.current = {
    subjectPid,
    predictorPid,
    question: fillName(item.q, subject.name),
    options: item.options,
  };
  d.sub = {};
  ctx.setStep(room, round, 'answer', ANSWER_MS);
}

function reveal(room, round, ctx) {
  const d = round.data;
  const { subjectPid, predictorPid } = d.current;
  const answers = { [subjectPid]: d.sub[subjectPid], [predictorPid]: d.sub[predictorPid] };
  const matched = answers[subjectPid] === answers[predictorPid];
  // Mind-meld: predictor +2. Miss: the fascinating subject gets +1 for being unpredictable.
  if (matched) ctx.addScore(room, round, predictorPid, 2);
  else ctx.addScore(room, round, subjectPid, 1);
  d.answers = answers;
  d.matched = matched;
  d.results.push(matched);
  ctx.setStep(room, round, 'reveal', REVEAL_MS);
}

export default {
  id: 'whoKnowsWho',
  name: 'من يعرف الآخر؟',
  emoji: '🔮',
  tagline: 'هل تعرف صديقك فعلاً؟',
  description: 'أحدكما يجيب عن نفسه بصدق، والآخر يتوقّع. الكشف يكون في اللحظة نفسها — بلا تراجع.' ,

  create(room, round, ctx) {
    round.data.items = pickFresh(room, 'whoKnowsWho', CONTENT.whoKnowsWho, QUESTIONS_PER_ROUND);
    round.data.idx = 0;
    round.data.results = [];
    startQuestion(room, round, ctx);
  },

  action(room, round, pid, action, ctx) {
    const d = round.data;
    if (round.step === 'answer' && action.type === 'answer') {
      if (pid !== d.current.subjectPid && pid !== d.current.predictorPid) return false;
      if (d.sub[pid] !== undefined) return false;
      if (!Number.isInteger(action.pick) || action.pick < 0 || action.pick >= d.current.options.length) return false;
      d.sub[pid] = action.pick;
      if (d.sub[d.current.subjectPid] !== undefined && d.sub[d.current.predictorPid] !== undefined) {
        reveal(room, round, ctx);
      }
      return true;
    }
    return false;
  },

  timeout(room, round, ctx) {
    const d = round.data;
    if (round.step === 'answer') {
      const { subjectPid, predictorPid, options } = d.current;
      if (d.sub[subjectPid] === undefined) d.sub[subjectPid] = pickIndex(options.length);
      if (d.sub[predictorPid] === undefined) d.sub[predictorPid] = pickIndex(options.length);
      reveal(room, round, ctx);
    } else if (round.step === 'reveal') {
      d.idx += 1;
      if (d.idx >= d.items.length) {
        const hits = d.results.filter(Boolean).length;
        ctx.summary(room, round, `Mind-melds: ${hits} of ${d.items.length} — ${hits === 2 ? 'you have studied each other 📚' : hits === 1 ? 'half psychic, half mysterious 🔮' : 'beautifully unpredictable 🌪️'}`);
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
      kind: 'whoKnowsWho',
      step: round.step,
      subjectPid: cur.subjectPid,
      predictorPid: cur.predictorPid,
      question: cur.question,
      options: cur.options,
      questionIndex: d.idx,
      totalQuestions: d.items.length,
      myRole: pid === cur.subjectPid ? 'subject' : 'predictor',
    };
    if (round.step === 'answer') {
      const submitted = {};
      for (const p of room.players) submitted[p.pid] = d.sub[p.pid] !== undefined;
      return { ...base, myPick: d.sub[pid] ?? null, submitted };
    }
    return { ...base, answers: d.answers, matched: d.matched };
  },
};
