// THE CHAOS WHEEL — alternating turns. The spinner lands on a challenge (animated in sync on both
// screens), does it or skips, and their friend rates the performance.
import { CONTENT } from '../../content/index.js';
import { pickFresh, pickIndex, cleanText, otherPid } from '../helpers.js';

const TURNS_PER_ROUND = 2;
const SPIN_WAIT_MS = 15000;
const SPIN_MS = 3600;
const CHALLENGE_MS = 48000;
const JUDGE_MS = 30000;
const RESULT_MS = 9000;
const RATINGS = { 0: '🙄', 1: '😂', 2: '🔥' };
const SEGMENTS = CONTENT.chaosWheel.segments;

function startSpin(room, round, ctx) {
  const d = round.data;
  const spinnerPid = room.players[d.turn % room.players.length].pid;
  d.current = {
    spinnerPid,
    watcherPid: otherPid(room, spinnerPid),
    segmentIndex: null,
    segment: null,
    prompt: null,
    response: null,
    rating: null,
    spin: null,
  };
  d.sub = {};
  ctx.setStep(room, round, 'spin', SPIN_WAIT_MS);
}

function doSpin(room, round, ctx) {
  const d = round.data;
  const cur = d.current;
  if (cur.segmentIndex !== null) return;
  let idx = pickIndex(SEGMENTS.length);
  if (idx === d.lastSegmentIndex && SEGMENTS.length > 1) {
    idx = (idx + 1 + pickIndex(SEGMENTS.length - 1)) % SEGMENTS.length;
  }
  const seg = SEGMENTS[idx];
  d.lastSegmentIndex = idx;
  cur.segmentIndex = idx;
  cur.segment = { id: seg.id, label: seg.label, emoji: seg.emoji, color: seg.color };
  cur.prompt = pickFresh(room, `wheel:${seg.id}`, seg.challenges);
  cur.response = null;
  cur.rating = null;
  cur.spin = { startedAt: ctx.now(), durationMs: SPIN_MS, id: `${round.number}-${d.turn}` };
  ctx.setStep(room, round, 'challenge', SPIN_MS + CHALLENGE_MS);
}

function recordSkip(room, round, ctx) {
  const d = round.data;
  const cur = d.current;
  const spinner = room.players.find((p) => p.pid === cur.spinnerPid);
  ctx.event(room, `${spinner ? spinner.name : 'أحدهما'} تراجع أمام العجلة 🙈`, 'warn');
  d.turns.push({
    spinnerPid: cur.spinnerPid,
    watcherPid: cur.watcherPid,
    skipped: true,
    segment: cur.segment,
    prompt: cur.prompt,
    response: null,
    rating: null,
    points: 0,
  });
  nextTurn(room, round, ctx);
}

function nextTurn(room, round, ctx) {
  const d = round.data;
  d.turn += 1;
  if (d.turn >= TURNS_PER_ROUND) {
    const parts = room.players.map((p) => {
      const pts = d.turns.filter((t) => t.spinnerPid === p.pid).reduce((s, t) => s + (t.points || 0), 0);
      return `${p.name} +${pts}`;
    });
    ctx.summary(room, round, `Wheel verdict — ${parts.join(' · ')}`);
  } else {
    startSpin(room, round, ctx);
  }
}

function judge(room, round, ctx, rating) {
  const d = round.data;
  const cur = d.current;
  if (cur.rating !== null) return;
  cur.rating = rating;
  ctx.addScore(room, round, cur.spinnerPid, rating);
  d.turns.push({
    spinnerPid: cur.spinnerPid,
    watcherPid: cur.watcherPid,
    skipped: false,
    segment: cur.segment,
    prompt: cur.prompt,
    response: cur.response,
    rating,
    points: rating,
  });
  ctx.setStep(room, round, 'result', RESULT_MS);
}

export default {
  id: 'chaosWheel',
  name: 'عجلة الفوضى',
  emoji: '🎡',
  tagline: 'أدرها. تقبّلها. عِشها.',
  description: 'أديرا عجلة التحديات بالتناوب. نفّذ ما تقع عليه العجلة أو تخطَّ، ثم ينتظر الحكم.' ,

  create(room, round, ctx) {
    round.data.turn = 0;
    round.data.turns = [];
    round.data.lastSegmentIndex = null;
    startSpin(room, round, ctx);
  },

  action(room, round, pid, action, ctx) {
    const d = round.data;
    const cur = d.current;

    if (round.step === 'spin' && cur.spinnerPid === pid) {
      if (action.type === 'spin') {
        doSpin(room, round, ctx);
        return true;
      }
      if (action.type === 'skip') {
        recordSkip(room, round, ctx);
        return true;
      }
    }

    if (round.step === 'challenge' && cur.spinnerPid === pid) {
      if (action.type === 'done') {
        if (cur.response !== null) return false;
        cur.response = { text: cleanText(action.text, 300) || '✅ Challenge accepted and destroyed!' };
        ctx.setStep(room, round, 'judge', JUDGE_MS);
        return true;
      }
      if (action.type === 'skip') {
        recordSkip(room, round, ctx);
        return true;
      }
    }

    if (round.step === 'judge' && cur.watcherPid === pid && action.type === 'rate') {
      const rating = Number(action.rating);
      if (![0, 1, 2].includes(rating) || cur.rating !== null) return false;
      judge(room, round, ctx, rating);
      return true;
    }
    return false;
  },

  timeout(room, round, ctx) {
    const d = round.data;
    if (round.step === 'spin') {
      doSpin(room, round, ctx); // auto-spin so nobody can stall the wheel
    } else if (round.step === 'challenge') {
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
      kind: 'chaosWheel',
      step: round.step,
      spinnerPid: cur.spinnerPid,
      watcherPid: cur.watcherPid,
      myRole: pid === cur.spinnerPid ? 'spinner' : 'watcher',
      turnIndex: d.turn,
      totalTurns: TURNS_PER_ROUND,
      segments: SEGMENTS.map((s) => ({ label: s.label, emoji: s.emoji, color: s.color })),
      scoreboard: d.turns.map((t) => ({ performerPid: t.spinnerPid, points: t.points || 0, skipped: !!t.skipped })),
    };
    if (round.step === 'spin') return base;
    if (round.step === 'challenge') {
      return {
        ...base,
        spin: cur.spin,
        segment: cur.segment,
        prompt: cur.prompt,
        submitted: cur.response !== null,
      };
    }
    if (round.step === 'judge') {
      return {
        ...base,
        segment: cur.segment,
        prompt: cur.prompt,
        response: cur.response,
        myRating: cur.rating,
        ratingIcons: RATINGS,
      };
    }
    return {
      ...base,
      segment: cur.segment,
      prompt: cur.prompt,
      response: cur.response,
      rating: cur.rating,
      points: cur.rating,
      ratingIcons: RATINGS,
    };
  },
};
