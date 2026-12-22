import { useState } from 'react';
import { AutoBar, Btn, Chip, ResultBanner, WaitingDots } from '../components/ui';
import { cn } from '../lib/utils';
import { EntryCard, PromptCard, byPid, type ModeProps } from './shared';

const MAX = 500;

export function MakeMeLaugh({ state, round, view, me, them, act }: ModeProps) {
  const [text, setText] = useState('');
  const submitted = !!view.submitted?.[me.pid];
  const theySubmitted = !!view.submitted?.[them.pid];
  const entries = view.entries as Record<string, string> | undefined;
  const votes = view.votes as Record<string, string> | undefined;
  const votesFor = view.votesFor as Record<string, number> | undefined;
  const myVote = view.myVote as string | undefined;

  if (view.step === 'perform') {
    return (
      <div className="space-y-4">
        <div className="flex justify-center">
          <Chip tone="accent" className="normal-case tracking-normal">🎭 {view.tag}</Chip>
        </div>
        <PromptCard label="مهمتك">{view.prompt}</PromptCard>

        {!submitted ? (
          <div className="space-y-3">
            <div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, MAX))}
                rows={4}
                placeholder="نفّذها بصوت عالٍ على مكالمة، ثم اكتب ما قلته هنا..."
                className="w-full resize-none rounded-2xl border border-white/10 bg-black/25 px-4 py-3.5 text-base leading-relaxed text-cream outline-none placeholder:text-cream/25 focus:border-[var(--accent-1)]"
              />
              <div className="mt-1.5 flex items-center justify-between px-1 text-[0.7rem] text-cream/35">
                <span>أدِّها مباشرة، ثم ثبّت النص 🎤</span>
                <span className="tabular-nums">{text.length}/{MAX}</span>
              </div>
            </div>
            <Btn variant="primary" size="lg" className="w-full" disabled={!text.trim()} onClick={() => act({ type: 'submit', text: text.trim() })}>
              ثبّت الإجابة 😤
            </Btn>
          </div>
        ) : (
          <div className="rounded-3xl border border-emerald-400/20 bg-emerald-400/[0.07] p-5 text-center">
            <div className="mb-2 text-3xl">✅</div>
            <p className="font-display text-lg font-extrabold">تم حفظ عرضك</p>
            <p className="mt-1 text-sm text-cream/60">لن يراه أحد قبل الكشف.</p>
            <div className="mt-4">
              {theySubmitted ? <WaitingDots text="يتم تجهيز الكشف..." /> : <WaitingDots text={`${them.name} ما زال يجهّز عرضه`} />}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (view.step === 'reveal') {
    const list = state.players;
    return (
      <div className="space-y-4">
        <div className="text-center">
          <h2 className="font-display text-2xl font-extrabold">العروض وصلت 🥁</h2>
          <p className="mt-1 text-sm text-cream/60">{view.prompt}</p>
        </div>
        <div className="space-y-3">
          {list.map((p, i) => (
            <EntryCard key={p.pid} player={p} text={entries?.[p.pid] || '...'} label={p.pid === me.pid ? 'عرضك' : 'عرضه'} delay={i * 140} />
          ))}
        </div>
        <div className="pt-1">
          <p className="mb-2 text-center text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-cream/35">التصويت يفتح</p>
          <AutoBar endsAt={round.endsAt} startedAt={round.stepStartedAt} label="استعدوا" />
        </div>
      </div>
    );
  }

  if (view.step === 'vote') {
    const list = state.players;
    return (
      <div className="space-y-4">
        <div className="text-center">
          <h2 className="font-display text-2xl font-extrabold">من كان الأضحك؟</h2>
          <p className="mt-1 text-sm text-cream/60">صوّت بصدق. هو يتحمّل.</p>
        </div>
        <div className="space-y-3">
          {list.map((p) => {
            const mine = p.pid === me.pid;
            const picked = myVote === p.pid;
            return (
              <button
                key={p.pid}
                type="button"
                disabled={!!myVote || mine}
                onClick={() => act({ type: 'vote', vote: p.pid })}
                className={`w-full rounded-2xl border p-3.5 text-right transition-all ${
                  mine
                    ? 'border-white/5 bg-white/[0.02] opacity-60'
                    : picked
                      ? 'border-[var(--accent-1)] bg-white/[0.1] shadow-[0_0_0_1px_var(--accent-1)]'
                      : myVote
                        ? 'border-white/10 bg-white/[0.03] opacity-55'
                        : 'border-white/10 bg-white/[0.05] active:scale-[0.99]'
                }`}
              >
                <div className="mb-2 flex items-center gap-2">
                  <span className="text-xl leading-none">{p.avatar}</span>
                  <span className="font-display font-bold">{p.name}</span>
                  {mine && <span className="text-[0.65rem] font-semibold text-cream/35">أنت</span>}
                  {picked && <span className="ms-auto text-sm">✅</span>}
                </div>
                <p className="whitespace-pre-wrap break-words text-[0.94rem] leading-relaxed text-cream/85">{entries?.[p.pid] || '...'}</p>
              </button>
            );
          })}
        </div>

        {!myVote ? (
          <button
            type="button"
            onClick={() => act({ type: 'vote', vote: 'tie' })}
            className="w-full rounded-2xl border border-dashed border-white/15 bg-transparent px-4 py-3 font-display text-sm font-semibold text-cream/65 active:scale-[0.99]"
          >
            🤝 تعادل — لا أستطيع الاختيار
          </button>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-center">
            {votes?.[them.pid] ? <p className="text-sm font-semibold text-cream/75">كلاكما صوّت. جاري كشف النتيجة…</p> : <WaitingDots text={`${them.name} ما زال يصوّت`} />}
          </div>
        )}
      </div>
    );
  }

  // result
  const list = state.players;
  const winnerPid = (view.winnerPids as string[] | undefined)?.[0];
  const isTie = !!view.tie;
  const meWon = !isTie && winnerPid === me.pid;
  return (
    <div className="space-y-4">
      <ResultBanner
        tone={isTie ? 'neutral' : meWon ? 'good' : 'fire'}
        emoji={isTie ? '🤝' : '🏆'}
        title={isTie ? 'تعادل كوميدي!' : `${byPid(state, winnerPid).name} فاز بالجولة!`}
        subtitle={isTie ? 'كلاكما حصل على +1 لأنكما أضحكتما بعضكما' : `${byPid(state, winnerPid).name} يحصل على +3 نقاط`}
      />
      <div className="space-y-3">
        {list.map((p) => {
          const won = !isTie && winnerPid === p.pid;
          return (
            <div key={p.pid} className={cn('rounded-2xl border p-3.5', won ? 'border-amber-300/40 bg-amber-300/[0.08]' : 'border-white/10 bg-white/[0.04]')}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xl leading-none">{p.avatar}</span>
                  <span className="font-display font-bold">{p.name}</span>
                  {p.pid === me.pid && <span className="text-[0.65rem] text-cream/35">أنت</span>}
                </div>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[0.7rem] font-bold text-cream/75">{votesFor?.[p.pid] || 0} صوت</span>
              </div>
              <p className="whitespace-pre-wrap break-words text-[0.94rem] leading-relaxed text-cream/85">{entries?.[p.pid] || '...'}</p>
            </div>
          );
        })}
      </div>
      <AutoBar endsAt={round.endsAt} startedAt={round.stepStartedAt} label="ملخص الجولة" />
    </div>
  );
}
