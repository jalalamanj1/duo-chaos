// STORY GONE WRONG — a live, synchronized collaborative story. Alternate lines, forced words, random twists.
// Each written line is worth +1. After the final line both players vote for the best line (+2 to its author).
import { CONTENT } from '../../content/index.js';
import { pickFresh, pickIndex, fillName, cleanText } from '../helpers.js';

const TOTAL_LINES = 6;
const LINE_MS = 42000;
const VOTE_MS = 28000;
const RESULT_MS = 13000;
const TWIST_TURNS = [2, 4]; // 0-based line indexes that get a mandatory twist

function startTurn(room, round, ctx) {
  const d = round.data;
  const activePid = room.players[d.turn % room.players.length].pid;
  const word = pickFresh(room, 'sgt:words', CONTENT.storyGoneWrong.words);
  const twist = TWIST_TURNS.includes(d.turn) ? pickFresh(room, 'sgt:twists', CONTENT.storyGoneWrong.twists) : null;
  d.current = { activePid, word, twist };
  d.sub = {};
  ctx.setStep(room, round, 'turn', LINE_MS);
}

function advance(room, round, ctx) {
  const d = round.data;
  d.turn += 1;
  if (d.turn >= TOTAL_LINES) {
    d.current = null;
    d.votes = {};
    d.title = pickFresh(room, 'sgt:titles', CONTENT.storyGoneWrong.titles);
    ctx.setStep(room, round, 'vote', VOTE_MS);
  } else {
    startTurn(room, round, ctx);
  }
}

function appendLine(room, round, ctx, pid, text, auto) {
  const d = round.data;
  const cur = d.current;
  d.lines.push({ pid, text, word: cur.word, twist: cur.twist, auto: !!auto });
  if (!auto) ctx.addScore(room, round, pid, 1);
  advance(room, round, ctx);
}

function tally(room, round, ctx) {
  const d = round.data;
  const counts = d.lines.map((_, i) => Object.values(d.votes).filter((v) => v === i).length);
  const best = Math.max(0, ...counts);
  const bestLineIndices = best > 0 ? counts.map((c, i) => (c === best ? i : -1)).filter((i) => i >= 0) : [];
  const bonusPids = [...new Set(bestLineIndices.map((i) => d.lines[i].pid))];
  bonusPids.forEach((pid) => ctx.addScore(room, round, pid, 2));
  d.result = { counts, bestLineIndices, bonusPids };
  ctx.setStep(room, round, 'result', RESULT_MS);
}

export default {
  id: 'storyGoneWrong',
  name: 'قصة خرجت عن السيطرة',
  emoji: '📖',
  tagline: 'تحفة كتبها شخصان غير مسؤولين.',
  description: 'اكتبا قصة سطراً بسطر مباشرة. كلمات إلزامية ومنعطفات مفاجئة تبقيها خارج السيطرة.' ,

  create(room, round, ctx) {
    const d = round.data;
    const owner = room.players[pickIndex(room.players.length)];
    d.starter = fillName(pickFresh(room, 'sgt:starters', CONTENT.storyGoneWrong.starters), owner.name);
    d.lines = [];
    d.turn = 0;
    d.votes = {};
    d.title = null;
    startTurn(room, round, ctx);
  },

  action(room, round, pid, action, ctx) {
    const d = round.data;
    if (round.step === 'turn' && action.type === 'line') {
      if (!d.current || pid !== d.current.activePid) return false;
      if (d.sub[pid]) return false;
      const text = cleanText(action.text, 300);
      if (!text) return false;
      d.sub[pid] = true;
      appendLine(room, round, ctx, pid, text, false);
      return true;
    }
    if (round.step === 'vote' && action.type === 'vote') {
      const idx = action.lineIndex;
      if (!Number.isInteger(idx) || idx < 0 || idx >= d.lines.length) return false;
      if (d.lines[idx].pid === pid) return false; // no voting for your own line
      if (d.votes[pid] !== undefined) return false;
      d.votes[pid] = idx;
      if (room.players.every((p) => d.votes[p.pid] !== undefined)) tally(room, round, ctx);
      return true;
    }
    return false;
  },

  timeout(room, round, ctx) {
    const d = round.data;
    if (round.step === 'turn') {
      const cur = d.current;
      const player = room.players.find((p) => p.pid === cur.activePid);
      const text = fillName(
        pickFresh(room, 'sgt:fallbacks', CONTENT.storyGoneWrong.fallbackLines),
        player ? player.name : 'someone',
      );
      appendLine(room, round, ctx, cur.activePid, text, true);
    } else if (round.step === 'vote') {
      for (const p of room.players) {
        if (d.votes[p.pid] === undefined) d.votes[p.pid] = -1; // abstain
      }
      tally(room, round, ctx);
    } else if (round.step === 'result') {
      const parts = room.players.map((p) => {
        const lines = d.lines.filter((l) => l.pid === p.pid && !l.auto).length;
        const bonus = (d.result?.bonusPids || []).includes(p.pid) ? 2 : 0;
        return `${p.name} +${lines + bonus}`;
      });
      ctx.summary(room, round, `Story points — ${parts.join(' · ')}`);
    } else {
      ctx.summary(room, round);
    }
  },

  view(room, round, pid) {
    const d = round.data;
    const base = {
      kind: 'storyGoneWrong',
      step: round.step,
      starter: d.starter,
      title: d.title || null,
      lines: d.lines,
      totalTurns: TOTAL_LINES,
    };
    if (round.step === 'turn') {
      return {
        ...base,
        turnIndex: d.turn,
        activePid: d.current.activePid,
        word: d.current.word,
        twist: d.current.twist,
        myTurn: pid === d.current.activePid,
      };
    }
    if (round.step === 'vote') {
      const votesSubmitted = {};
      for (const p of room.players) votesSubmitted[p.pid] = d.votes[p.pid] !== undefined;
      return { ...base, myVote: d.votes[pid] ?? null, votesSubmitted };
    }
    return { ...base, votes: { ...d.votes }, counts: d.result.counts, bestLineIndices: d.result.bestLineIndices, bonusPids: d.result.bonusPids };
  },
};
