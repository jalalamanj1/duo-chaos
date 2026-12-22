import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { Player } from '../types';
import { AutoBar, Avatar, Btn, ResultBanner, WaitingDots } from '../components/ui';
import { cn } from '../lib/utils';
import { byPid, type ModeProps } from './shared';

const MAX_LEN = 300;

interface StoryLineData { pid: string; text: string; word: string | null; twist: string | null; auto?: boolean; }

function TwistBanner({ twist }: { twist: string }) {
  return (
    <div className="mt-2.5 flex items-start gap-2 rounded-2xl border border-rose-400/25 bg-rose-500/10 px-3.5 py-2.5">
      <span className="text-lg leading-none">🌀</span>
      <div>
        <p className="text-[0.6rem] font-extrabold uppercase tracking-[0.18em] text-rose-200/75">منعطف إجباري</p>
        <p className="mt-0.5 font-display text-[0.95rem] font-bold leading-snug text-stone-800">{twist}</p>
      </div>
    </div>
  );
}

function StoryLine({ line, author, isMine, highlight, selected, badge, onClick }: { line: StoryLineData; author: Player; isMine?: boolean; highlight?: boolean; selected?: boolean; badge?: ReactNode; onClick?: () => void }) {
  const Comp: any = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'block w-full rounded-2xl border p-3 text-right transition-all duration-200',
        highlight ? 'border-amber-300/50 bg-amber-300/[0.08]' : selected ? 'border-black/[0.20] bg-white/95' : 'border-black/[0.08] bg-white/75',
        onClick && 'cursor-pointer touch-manipulation hover:bg-white/90 active:scale-[0.99]',
      )}
    >
      {(line.twist || line.word) && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {line.twist && <span className="rounded-full border border-rose-400/20 bg-rose-500/10 px-2.5 py-1 text-[0.68rem] font-semibold text-rose-100">🌀 {line.twist}</span>}
          {line.word && <span className="rounded-full border border-black/[0.08] bg-white/85 px-2.5 py-1 text-[0.68rem] font-semibold text-stone-800/75">كلمة إلزامية: “{line.word}”</span>}
        </div>
      )}
      <p className={cn('break-words text-[0.97rem] leading-relaxed', line.auto ? 'italic text-stone-800/50' : 'text-stone-800/92')}>{line.text}</p>
      <div className="mt-2 flex items-center gap-1.5">
        <Avatar emoji={author.avatar} size="xs" />
        <span className="text-[0.72rem] font-semibold text-stone-800/55">{author.name}</span>
        {line.auto && <span className="text-[0.66rem] text-stone-800/35">· إضافة تلقائية</span>}
        {isMine && <span className="text-[0.6rem] font-bold text-stone-800/35">أنت</span>}
        {badge && <span className="me-auto text-[0.7rem] font-bold text-stone-800/85">{badge}</span>}
      </div>
    </Comp>
  );
}

export function StoryGoneWrong({ state, round, view, me, them, act }: ModeProps) {
  const [draft, setDraft] = useState('');
  useEffect(() => { setDraft(''); }, [view.turnIndex, view.step]);
  const lines = view.lines as StoryLineData[];

  if (view.step === 'turn') {
    const myTurn = !!view.myTurn;
    const word = view.word as string;
    const twist = view.twist as string | null;
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[0.66rem] font-bold uppercase tracking-[0.16em] text-stone-800/40">السطر {view.turnIndex + 1} من {view.totalTurns}</span>
          <span className="text-[0.68rem] font-semibold text-stone-800/45">{myTurn ? '✍️ دورك' : `دور ${them.name}`}</span>
        </div>
        <div className="rounded-2xl border border-black/[0.08] bg-white/75 p-3">
          <p className="text-[0.6rem] font-bold uppercase tracking-[0.18em] text-stone-800/35">البداية</p>
          <p className="mt-1 text-[0.92rem] italic leading-snug text-stone-800/70">{view.starter}</p>
        </div>
        {lines.length > 0 && <div className="space-y-2">{lines.map((line, i) => <div key={i} className={i === lines.length - 1 ? 'animate-rise' : ''}><StoryLine line={line} author={byPid(state, line.pid)} isMine={line.pid === me.pid} /></div>)}</div>}
        <div className={cn('rounded-3xl border p-4', myTurn ? 'border-black/[0.14] bg-white/85' : 'border-dashed border-black/[0.10] bg-white/60')}>
          <p className="font-display text-lg font-extrabold">{myTurn ? `سطرُك يا ${me.name}` : `${them.name} يكتب الآن...`}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span className="text-[0.66rem] font-bold uppercase tracking-wider text-stone-800/45">{myTurn ? 'يجب أن تتضمن كلمة' : 'الكلمة الإلزامية'}</span>
            <span className="rounded-xl px-3 py-1 font-display text-xl font-extrabold text-stone-900 shadow-lg" style={{ backgroundImage: 'linear-gradient(135deg, var(--accent-1, #f59e8b), var(--accent-2, #f3c969))' }}>{word}</span>
          </div>
          {twist && <TwistBanner twist={twist} />}
          {myTurn ? (
            <>
              <textarea value={draft} onChange={(e) => setDraft(e.target.value.slice(0, MAX_LEN))} rows={3} placeholder="اكتب السطر التالي من القصة..." className="mt-3 w-full resize-none rounded-2xl border border-black/[0.08] bg-black/[0.04] px-3.5 py-3 text-[0.97rem] leading-relaxed text-stone-800 placeholder:text-stone-400 focus:border-black/[0.18] focus:outline-none" />
              <Btn variant="primary" size="lg" className="mt-3 w-full" disabled={!draft.trim()} onClick={() => act({ type: 'line', text: draft.trim() })}>أضف السطر ✍️</Btn>
              <p className="mt-2 text-center text-[0.7rem] text-stone-800/40">اجعلها قصيرة وفوضوية. كلاكما يراها مباشرة.</p>
            </>
          ) : (
            <WaitingDots className="mt-3" text="الحبر يجف..." />
          )}
        </div>
      </div>
    );
  }

  if (view.step === 'vote') {
    const myVote = view.myVote as number | null;
    const theyVoted = !!view.votesSubmitted?.[them.pid];
    return (
      <div className="space-y-3">
        <div className="text-center">
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-stone-800/40">التحفة النهائية</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold leading-tight">“{view.title}”</h2>
        </div>
        <div className="rounded-2xl border border-black/[0.08] bg-white/75 p-3"><p className="text-[0.92rem] italic leading-snug text-stone-800/70">{view.starter}</p></div>
        <div className="space-y-2">
          {lines.map((line, i) => {
            const mine = line.pid === me.pid;
            return <StoryLine key={i} line={line} author={byPid(state, line.pid)} isMine={mine} selected={myVote === i} onClick={!mine && myVote === null ? () => act({ type: 'vote', lineIndex: i }) : undefined} badge={myVote === i ? 'صوتك ✓' : undefined} />;
          })}
        </div>
        {myVote === null ? (
          <p className="text-center text-xs leading-relaxed text-stone-800/45">اضغط على السطر الذي أفسد القصة بأجمل طريقة. لا يمكنك التصويت لنفسك.</p>
        ) : (
          <div className="animate-pop rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-center text-sm font-semibold text-emerald-700">
            تم تسجيل صوتك ✓ {theyVoted ? 'جاري الحسم...' : `بانتظار تصويت ${them.name}...`}
          </div>
        )}
        {myVote === null && theyVoted && <WaitingDots text={`${them.name} صوّت بالفعل — دورك`} />}
      </div>
    );
  }

  const counts = (view.counts || []) as number[];
  const best = (view.bestLineIndices || []) as number[];
  const bestAuthors = [...new Set(best.map((i) => byPid(state, lines[i]?.pid).name))];
  return (
    <div className="space-y-3">
      <div className="text-center">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-stone-800/40">التحفة النهائية</p>
        <h2 className="mt-1 font-display text-2xl font-extrabold leading-tight">“{view.title}”</h2>
      </div>
      {best.length ? (
        <ResultBanner
          tone="fire"
          emoji="🏆"
          title={bestAuthors.length > 1 ? `تعادل! ${bestAuthors.join(' و ')} كتبا أفضل سطر` : `${bestAuthors[0]} كتب أفضل سطر!`}
          subtitle={`+2 مكافأة · ${(() => { const v = Math.max(...best.map((i) => counts[i] || 0)); return `${v} ${v === 1 ? 'صوت' : 'أصوات'}`; })()} للسطر الفائز`}
        />
      ) : (
        <ResultBanner tone="neutral" emoji="📖" title="لا أصوات — القصة انتصرت" subtitle="لا مكافأة هذه المرة. الحبكة وحدها كسبت." />
      )}
      <div className="rounded-2xl border border-black/[0.08] bg-white/75 p-3"><p className="text-[0.92rem] italic leading-snug text-stone-800/70">{view.starter}</p></div>
      <div className="space-y-2">
        {lines.map((line, i) => (
          <StoryLine key={i} line={line} author={byPid(state, line.pid)} isMine={line.pid === me.pid} highlight={best.includes(i)} badge={best.includes(i) ? `🏆 ${counts[i] || 0}` : counts[i] > 0 ? `${counts[i]}` : undefined} />
        ))}
      </div>
      <AutoBar endsAt={round.endsAt} startedAt={round.stepStartedAt} label="ملخص الجولة" />
    </div>
  );
}
