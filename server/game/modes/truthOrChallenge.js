// TRUTH OR CHALLENGE — alternating turns. Choose, respond, then your friend delivers the verdict.
// Skipping is always allowed and never costs points.
import { CONTENT } from '../../content/index.js';
import { pickFresh, cleanText, otherPid } from '../helpers.js';

const TURNS_PER_ROUND = 2;
const CHOOSE_MS = 20000;
const TRUTH_MS = 50000;
const CHALLENGE_MS = 65000;
const JUDGE_MS = 30000;
const RESULT_MS = 9000;
const RATINGS = { 0: '🙄', 1: '😂', 2: '🔥' };

function startTurn(room, round, ctx) {
  const d = round.data;
  const performerPid = room.players[d.turn].pid;
  d.current = { performerPid, judgePid: otherPid(room, performerPid), kind: null, prompt: null, response: null, rating: null };
  d.sub = {};
  ctx.setStep(room, round, 'choose', CHOOSE_MS);
}

function nextTurn(room, round, ctx) {
  const d = round.data;
  d.turn += 1;
  if (d.turn >= TURNS_PER_ROUND) {
    const parts = room.players.map((p) => {
      const pts = d.turns.filter((t) => t.performerPid === p.pid).reduce((s, t) => s + (t.points || 0), 0);
      return `${p.name} +${pts}`;
    });
    ctx.summary(room, round, `Verdict points — ${parts.join(' · ')}`);
  } else {
    startTurn(room, round, ctx);
  }
}

function recordSkip(room, round, ctx) {
  const d = round.data;
  const cur = d.current;
  const performer = room.players.find((p) => p.pid === cur.performerPid);
  ctx.event(room, `${performer ? performer.name : 'أحدهما'} تخطّى ${cur.kind === 'truth' ? 'الحقيقة' : cur.kind === 'challenge' ? 'التحدي' : 'دوره'} 🙈`, 'warn');
  d.turns.push({
    performerPid: cur.performerPid,
    judgePid: cur.judgePid,
    skipped: true,
    kind: cur.kind,
    prompt: cur.prompt,
    response: null,
    rating: null,
    points: 0,
  });
  nextTurn(room, round, ctx);
}

function judge(room, round, ctx, rating) {
  const d = round.data;
  const cur = d.current;
  if (cur.rating !== null) return;
  cur.rating = rating;
  ctx.addScore(room, round, cur.performerPid, rating);
  d.turns.push({
    performerPid: cur.performerPid,
    judgePid: cur.judgePid,
    skipped: false,
    kind: cur.kind,
    prompt: cur.prompt,
    response: cur.response,
    rating,
    points: rating,
  });
  ctx.setStep(room, round, 'result', RESULT_MS);
}

export default {
  id: 'truthOrChallenge',
  name: 'حقيقة أم تحدٍ',
  emoji: '🎭',
  tagline: 'اختر جرأتك.',
  description: 'حقيقة أم تحدٍ؟ أجب أو نفّذ أو تخطَّ — وصديقك يقيّم النتيجة. التخطي متاح دائماً.' ,

  create(room, round, ctx) {
    round.data.turn = 0;
    round.data.turns = [];
    startTurn(room, round, ctx);
  },

  action(room, round, pid, action, ctx) {
    const d = round.data;
    const cur = d.current;

    if (round.step === 'choose' && cur.performerPid === pid) {
      if (action.type === 'choose' && (action.kind === 'truth' || action.kind === 'challenge')) {
        cur.kind = action.kind;
        cur.prompt =
          action.kind === 'truth'
            ? pickFresh(room, 'toc:truths', CONTENT.truthOrChallenge.truths || [])
            : pickFresh(room, 'toc:challenges', CONTENT.truthOrChallenge.challenges || CONTENT.truthOrChallenge.dares || []);
        ctx.setStep(room, round, 'respond', action.kind === 'truth' ? TRUTH_MS : CHALLENGE_MS);
        return true;
      }
      if (action.type === 'skip') {
        recordSkip(room, round, ctx);
        return true;
      }
    }

    if (round.step === 'respond' && cur.performerPid === pid) {
      if (action.type === 'submit') {
        let text = cleanText(action.text, 500);
        // A challenge can be claimed with no explanation — a truth needs actual words.
        if (!text && cur.kind === 'challenge') text = '✅ Challenge accepted and destroyed!';
        if (!text) return false;
        cur.response = { text };
        ctx.setStep(room, round, 'judge', JUDGE_MS);
        return true;
      }
      if (action.type === 'skip') {
        recordSkip(room, round, ctx);
        return true;
      }
    }

    if (round.step === 'judge' && cur.judgePid === pid && action.type === 'rate') {
      const rating = Number(action.rating);
      if (![0, 1, 2].includes(rating) || cur.rating !== null) return false;
      judge(room, round, ctx, rating);
      return true;
    }
    return false;
  },

  timeout(room, round, ctx) {
    const d = round.data;
    if (round.step === 'choose' || round.step === 'respond') {
      recordSkip(room, round, ctx);
    } else if (round.step === 'judge') {
      judge(room, round, ctx, 1);
    } else if (round.step === 'result') {
      nextTurn(room, round, ctx);
    } else {
      ctx.summary(room, round);
    }
  },

  view(room, round, pid) {
    const d = round.data;
    const cur = d.current;
    const base = {
      kind: 'truthOrChallenge',
      step: round.step,
      performerPid: cur.performerPid,
      judgePid: cur.judgePid,
      myRole: pid === cur.performerPid ? 'performer' : 'judge',
      turnIndex: d.turn,
      totalTurns: TURNS_PER_ROUND,
      scoreboard: d.turns.map((t) => ({ performerPid: t.performerPid, points: t.points || 0, skipped: !!t.skipped })),
    };
    if (round.step === 'choose') return base;
    if (round.step === 'respond') {
      return { ...base, kindOfTask: cur.kind, prompt: cur.prompt, submitted: cur.response !== null };
    }
    if (round.step === 'judge') {
      return { ...base, kindOfTask: cur.kind, prompt: cur.prompt, response: cur.response, myRating: cur.rating, ratingIcons: RATINGS };
    }
    return { ...base, kindOfTask: cur.kind, prompt: cur.prompt, response: cur.response, rating: cur.rating, points: cur.rating, ratingIcons: RATINGS };
  },
};
