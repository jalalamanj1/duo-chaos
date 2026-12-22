// MAKE ME LAUGH — both players perform the same absurd prompt, then vote on who made them laugh.
import { CONTENT } from '../../content/index.js';
import { pickFresh, cleanText } from '../helpers.js';

const PERFORM_MS = 75000;
const REVEAL_MS = 6000;
const VOTE_MS = 30000;
const RESULT_MS = 10000;
const SILENCE_LINE = '(stood in silence… 🦗)';

function bothSubmitted(room, d) {
  return room.players.every((p) => typeof d.sub[p.pid] === 'string');
}

function reveal(room, round, ctx) {
  round.data.votes = {};
  ctx.setStep(room, round, 'reveal', REVEAL_MS);
}

function tally(room, round, ctx) {
  const d = round.data;
  const [p1, p2] = room.players.map((p) => p.pid);
  const votesFor = { [p1]: 0, [p2]: 0 };
  for (const voter of [p1, p2]) {
    const target = d.votes[voter];
    // A voter may only award their vote to their friend's entry (or abstain with 'tie' / no vote).
    if (target === p1 || target === p2) votesFor[target] += 1;
  }
  let winnerPids;
  let tie = false;
  if (votesFor[p1] === votesFor[p2]) {
    tie = true;
    winnerPids = [p1, p2];
    ctx.addScore(room, round, p1, 1);
    ctx.addScore(room, round, p2, 1);
  } else {
    const champ = votesFor[p1] > votesFor[p2] ? p1 : p2;
    winnerPids = [champ];
    ctx.addScore(room, round, champ, 3);
  }
  d.result = { votesFor, winnerPids, tie };
  ctx.setStep(room, round, 'result', RESULT_MS);
}

export default {
  id: 'makeMeLaugh',
  name: 'أضحكني',
  emoji: '🤣',
  tagline: 'قدّم عرضك. وافضح نفسك بأناقة.',
  description: 'يحصل كلاكما على المهمة نفسها. قدّم عرضك أو اكتب ردك، ثم صوّتا بسرّية لمن كان الأضحك.' ,

  create(room, round, ctx) {
    const item = pickFresh(room, 'makeMeLaugh', CONTENT.makeMeLaugh);
    round.data.tag = item.tag;
    round.data.prompt = item.prompt;
    round.data.sub = {};
    round.data.votes = {};
    ctx.setStep(room, round, 'perform', PERFORM_MS);
  },

  action(room, round, pid, action, ctx) {
    const d = round.data;
    if (round.step === 'perform' && action.type === 'submit') {
      if (!room.players.some((p) => p.pid === pid)) return false;
      if (typeof d.sub[pid] === 'string') return false;
      const text = cleanText(action.text, 500);
      if (!text) return false;
      d.sub[pid] = text;
      if (bothSubmitted(room, d)) reveal(room, round, ctx);
      return true;
    }
    if (round.step === 'vote' && action.type === 'vote') {
      if (!room.players.some((p) => p.pid === pid)) return false;
      if (d.votes[pid] !== undefined) return false;
      if (action.vote !== 'tie' && !room.players.some((p) => p.pid === action.vote && p.pid !== pid)) return false;
      d.votes[pid] = action.vote;
      if (room.players.every((p) => d.votes[p.pid] !== undefined)) tally(room, round, ctx);
      return true;
    }
    return false;
  },

  timeout(room, round, ctx) {
    const d = round.data;
    if (round.step === 'perform') {
      for (const p of room.players) {
        if (typeof d.sub[p.pid] !== 'string') d.sub[p.pid] = SILENCE_LINE;
      }
      reveal(room, round, ctx);
    } else if (round.step === 'reveal') {
      ctx.setStep(room, round, 'vote', VOTE_MS);
    } else if (round.step === 'vote') {
      for (const p of room.players) {
        if (d.votes[p.pid] === undefined) d.votes[p.pid] = 'tie';
      }
      tally(room, round, ctx);
    } else if (round.step === 'result') {
      const r = d.result;
      ctx.summary(room, round, r.tie ? 'The crowd could not decide — shared glory 🤝' : 'A decisive laugh victory 🏆');
    } else {
      ctx.summary(room, round);
    }
  },

  view(room, round, pid) {
    const d = round.data;
    const base = {
      kind: 'makeMeLaugh',
      step: round.step,
      tag: d.tag,
      prompt: d.prompt,
    };
    if (round.step === 'perform') {
      const submitted = {};
      for (const p of room.players) submitted[p.pid] = typeof d.sub[p.pid] === 'string';
      return { ...base, submitted };
    }
    const entries = { ...d.sub };
    if (round.step === 'reveal') return { ...base, entries };
    if (round.step === 'vote') {
      const votesSubmitted = {};
      for (const p of room.players) votesSubmitted[p.pid] = d.votes[p.pid] !== undefined;
      return { ...base, entries, myVote: d.votes[pid] ?? null, votesSubmitted };
    }
    return { ...base, entries, votes: { ...d.votes }, votesFor: d.result.votesFor, winnerPids: d.result.winnerPids, tie: d.result.tie };
  },
};
