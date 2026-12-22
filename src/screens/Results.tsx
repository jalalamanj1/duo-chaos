import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Player, RoomState } from '../types';
import { MODE_META } from '../lib/modes';
import { emitAck } from '../lib/socket';
import { cn } from '../lib/utils';
import { Avatar, Backdrop, Btn, Chip, ErrorNote, SectionLabel } from '../components/ui';

const FUNNY_TITLES = [
  'رئيس قسم الفوضى',
  'عبقري اللحظة الأخيرة',
  'مدير المواقف العشوائية',
  'خبير الضحك تحت الضغط',
  'دكتور القرارات الغريبة',
  'سفير الطاقة غير المفهومة',
  'قائد خطة بلا خطة',
  'أسطورة التبرير المقنع',
  'وزير السناك الرسمي',
  'صاحب الرد المتأخر العبقري',
];

const CONFETTI_COLORS = ['#7c6cff', '#5cc8ff', '#f3c969', '#5ee6a8', '#ff7a90', '#c4b5fd', '#93c5fd'];

interface ResultsProps {
  state: RoomState;
  connected: boolean;
  onLeave: () => void;
}

function funnyTitleFor(p: Player, index: number) {
  const seed = [...p.name].reduce((s, ch) => s + ch.charCodeAt(0), 0) + index * 3;
  return FUNNY_TITLES[seed % FUNNY_TITLES.length];
}

export function Results({ state, connected, onLeave }: ResultsProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isHost = state.hostPid === state.you;

  const pieces = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 3,
        duration: 3.2 + Math.random() * 2.8,
        drift: Math.round(Math.random() * 180 - 90),
        spin: Math.round(420 + Math.random() * 780),
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        w: 6 + Math.random() * 7,
        h: 10 + Math.random() * 12,
        round: Math.random() > 0.6,
      })),
    [],
  );

  const sorted = [...state.players].sort((a, b) => b.score - a.score);
  const winners = state.players.filter((p) => state.winnerPids.includes(p.pid));
  const tie = winners.length > 1 || state.winnerPids.length === 0;
  const diff = sorted.length >= 2 ? sorted[0].score - sorted[1].score : 0;
  const roast =
    diff === 0
      ? 'توازن كامل. فوضى عادلة بشكل مريب.'
      : diff <= 3
        ? 'فارق ضئيل جداً. النهاية كانت على الحافة.'
        : diff <= 8
          ? 'فوز واضح، لكن المباراة كانت ممتعة.'
          : 'انتصار حاسم. النتائج تتكلم.';

  // Only outright round wins count — shared ties are not victories for either side.
  const roundsWon = (pid: string) =>
    state.history.filter((h) => {
      const vals = state.players.map((p) => h.gains[p.pid] || 0);
      const max = Math.max(...vals);
      return max > 0 && (h.gains[pid] || 0) === max && vals.filter((v) => v === max).length === 1;
    }).length;

  async function rematch() {
    if (busy) return;
    setError(null);
    setBusy('rematch');
    const res = await emitAck('game:rematch');
    setBusy(null);
    if (!res.ok) setError(res.error);
  }

  async function toLobby() {
    if (busy) return;
    setError(null);
    setBusy('lobby');
    const res = await emitAck('game:lobby');
    setBusy(null);
    if (!res.ok) setError(res.error);
  }

  function leave() {
    if (window.confirm('مغادرة الغرفة؟')) onLeave();
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#f6f3ee] text-stone-800">
      <Backdrop colors={['#7c6cff', '#f3c969']} />

      <div aria-hidden className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
        {pieces.map((p, i) => (
          <span
            key={i}
            className="confetti-piece"
            style={{ left: `${p.left}%`, width: p.w, height: p.h, backgroundColor: p.color, borderRadius: p.round ? '9999px' : '2px', animationDelay: `${p.delay}s`, animationDuration: `${p.duration}s`, '--drift': `${p.drift}px`, '--spin': `${p.spin}deg` } as CSSProperties}
          />
        ))}
      </div>

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-safe pb-safe">
        {!connected && (
          <div className="animate-slide-in fixed inset-x-0 top-0 z-50 bg-amber-300 px-4 py-2 text-center text-xs font-bold text-amber-950">
            انقطع الاتصال — جارٍ إعادة الاتصال...
          </div>
        )}

        <div className="flex items-center justify-between py-4">
          <button type="button" onClick={leave} className="rounded-xl px-2 py-1 text-sm font-semibold text-stone-800/55 transition hover:text-stone-800">خروج</button>
          <Chip tone="accent">{state.history.length} جولات</Chip>
        </div>

        <header className="text-center">
          <div className="animate-breathe text-5xl leading-none">🏆</div>
          <p className="mt-3 text-[0.66rem] font-bold uppercase tracking-[0.18em] text-stone-800/45">النتيجة النهائية</p>
          <h1 className="mt-2 font-display text-[2.4rem] font-extrabold leading-[1.05] text-balance">
            {tie ? (
              <>تعادل <span className="bg-gradient-to-l from-[#7c6cff] to-[#f3c969] bg-clip-text text-transparent">مذهل!</span></>
            ) : (
              <><span className="bg-gradient-to-l from-[#f3c969] via-[#c4b5fd] to-[#7c6cff] bg-clip-text text-transparent">{sorted[0].name}</span> يفوز باللقب</>
            )}
          </h1>
          <p className="mx-auto mt-2 max-w-[19rem] text-sm leading-snug text-stone-800/60">{roast}</p>
        </header>

        <section className="mt-6 space-y-3">
          {sorted.map((p, i) => {
            const champion = tie || state.winnerPids.includes(p.pid);
            const title = champion && !tie ? '👑 بطل الفوضى' : tie ? '🤝 بطلان بالفوضى' : funnyTitleFor(p, i);
            return (
              <div key={p.pid} className={cn('animate-rise relative overflow-hidden rounded-3xl border p-4', champion ? 'border-amber-300/35 bg-gradient-to-br from-amber-300/[0.1] via-white/[0.05] to-transparent' : 'border-black/[0.08] bg-white/75')} style={{ animationDelay: `${i * 120}ms` }}>
                <div className="flex items-center gap-3.5">
                  <div className="relative">
                    <Avatar emoji={p.avatar} size="lg" />
                    {champion && <span className="absolute -right-1.5 -top-1.5 text-xl drop-shadow">👑</span>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-xl font-extrabold leading-tight">
                      {p.name}
                      {p.pid === state.you && <span className="me-1.5 text-[0.62rem] font-bold text-stone-800/40">أنت</span>}
                    </p>
                    <p className="mt-0.5 text-[0.8rem] font-semibold text-stone-800/55">{title}</p>
                    <p className="mt-1 text-[0.7rem] text-stone-800/40">🏆 {roundsWon(p.pid)} جولات فاز بها</p>
                  </div>
                  <div className="shrink-0 text-left">
                    <p className={cn('font-display text-[2.6rem] font-extrabold leading-none tabular-nums', champion ? 'text-amber-800' : 'text-stone-800/80')}>{p.score}</p>
                    <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-stone-800/40">نقطة</p>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {state.history.length > 0 && (
          <section className="mt-6">
            <SectionLabel className="mb-2">ملخص الجولات</SectionLabel>
            <div className="overflow-hidden rounded-3xl border border-black/[0.08] bg-white/[0.035]">
              <div className="grid grid-cols-[1fr_auto_auto] items-center gap-2 border-b border-black/[0.08] px-3.5 py-2.5 text-[0.62rem] font-bold uppercase tracking-wider text-stone-800/40">
                <span>اللعبة</span>
                {sorted.map((p) => (
                  <span key={p.pid} className="flex w-14 items-center justify-end gap-1">
                    <span className="inline-flex h-6 w-6 overflow-hidden rounded-full bg-[#f3efe8] align-middle">{/^[A-Za-z0-9_-]+$/.test(p.avatar) ? <img src={`/avatars/${p.avatar}.webp`} alt="" className="h-full w-full object-cover" /> : p.avatar}</span>
                    <span className="max-w-[52px] truncate">{p.name}</span>
                  </span>
                ))}
              </div>
              {state.history.map((h) => {
                const vals = sorted.map((p) => h.gains[p.pid] || 0);
                const max = Math.max(...vals);
                return (
                  <div key={h.roundNumber} className="grid grid-cols-[1fr_auto_auto] items-center gap-2 border-b border-black/[0.05] px-3.5 py-2.5 last:border-b-0">
                    <span className="flex min-w-0 items-center gap-2 text-sm">
                      <span className="text-base">{h.modeEmoji || MODE_META[h.modeId]?.emoji}</span>
                      <span className="truncate font-semibold text-stone-800/80">{h.modeName}</span>
                    </span>
                    {sorted.map((p) => {
                      const g = h.gains[p.pid] || 0;
                      return <span key={p.pid} className={cn('w-14 text-left font-display text-sm font-extrabold tabular-nums', g > 0 && g === max ? 'text-emerald-300' : g > 0 ? 'text-stone-800/75' : 'text-stone-800/30')} dir="ltr">+{g}</span>;
                    })}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <div className="mt-6 space-y-2.5 pb-3">
          <ErrorNote>{error}</ErrorNote>
          {isHost ? (
            <>
              <Btn variant="primary" size="lg" className="w-full" onClick={rematch} loading={busy === 'rematch'} disabled={busy !== null}>{busy === 'rematch' ? 'جارٍ تجهيز جولة جديدة...' : 'إعادة المباراة 🔁'}</Btn>
              <Btn variant="soft" size="md" className="w-full" onClick={toLobby} loading={busy === 'lobby'} disabled={busy !== null}>العودة إلى اللوبي</Btn>
            </>
          ) : (
            <div className="rounded-2xl border border-black/[0.08] bg-white/75 px-4 py-3.5 text-center text-sm text-stone-800/60">
              <span className="animate-blink inline-block">بانتظار المضيف لبدء إعادة المباراة...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
