import { useEffect, useRef, useState } from 'react';
import { AutoBar, Btn, ResultBanner, WaitingDots } from '../components/ui';
import { serverNow } from '../lib/clock';
import { EntryCard, PromptCard, byPid, type ModeProps } from './shared';

const CX = 150;
const CY = 150;
const RADIUS = 136;

interface WheelSegment { label: string; emoji: string; color: string; }

function polar(r: number, angleDeg: number): [number, number] {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
}

function segmentPath(startDeg: number, endDeg: number, r: number) {
  const [x1, y1] = polar(r, startDeg);
  const [x2, y2] = polar(r, endDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${CX} ${CY} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
}

function targetRotation(current: number, index: number, n: number) {
  const step = 360 / n;
  const desired = (360 - (((index + 0.5) * step) % 360)) % 360;
  const curMod = ((current % 360) + 360) % 360;
  const delta = (desired - curMod + 360) % 360;
  return current + 360 * 5 + delta;
}

function Wheel({ segments, rotation, transition }: { segments: WheelSegment[]; rotation: number; transition: string }) {
  const n = segments.length;
  const step = 360 / n;
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[300px]">
      <div className="absolute inset-4 rounded-full opacity-40 blur-2xl" style={{ background: `conic-gradient(${segments.map((s, i) => `${s.color} ${(i / n) * 100}% ${((i + 1) / n) * 100}%`).join(', ')})` }} />
      <svg viewBox="0 0 300 300" className="relative h-full w-full overflow-visible drop-shadow-[0_20px_40px_rgba(0,0,0,0.5)]" style={{ transform: `rotate(${rotation}deg)`, transition }}>
        <circle cx={CX} cy={CY} r={RADIUS + 6} fill="#0f1020" stroke="rgba(255,255,255,0.18)" strokeWidth="3" />
        {segments.map((s, i) => {
          const mid = (i + 0.5) * step;
          const words = s.label.split(' ');
          const flip = mid > 90 && mid < 270;
          const baseY = CY - RADIUS * (words.length > 1 ? 0.56 : 0.62);
          const [ex, ey] = polar(RADIUS * 0.82, mid);
          return (
            <g key={i}>
              <path d={segmentPath(i * step, (i + 1) * step, RADIUS)} fill={s.color} stroke="#0f1020" strokeWidth="2.5" strokeLinejoin="round" />
              <g transform={`rotate(${mid} ${CX} ${CY})`}>
                {words.map((w, wi) => {
                  const y = baseY + wi * 12;
                  const size = w.length >= 7 ? 8.6 : w.length >= 6 ? 9.6 : 11;
                  return (
                    <text key={wi} x={CX} y={y} textAnchor="middle" fontSize={size} fontWeight="800" fill="#1a1530" fontFamily="'Readex Pro', 'IBM Plex Sans Arabic', sans-serif" transform={flip ? `rotate(180 ${CX} ${y})` : undefined} style={{ userSelect: 'none' }}>
                      {w}
                    </text>
                  );
                })}
              </g>
              <text x={ex} y={ey} textAnchor="middle" dominantBaseline="central" fontSize="21" style={{ userSelect: 'none' }}>{s.emoji}</text>
            </g>
          );
        })}
        <circle cx={CX} cy={CY} r={RADIUS - 11} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" strokeDasharray="3 6" />
      </svg>
      <div className="absolute left-1/2 top-1/2 flex h-[21%] w-[21%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] border-[#0f1020] bg-cream text-2xl shadow-[0_6px_18px_rgba(0,0,0,0.45)]">🎡</div>
      <div className="absolute left-1/2 top-[-8px] z-10 -translate-x-1/2 drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]">
        <div className="h-0 w-0 border-x-[13px] border-t-[24px] border-x-transparent border-t-cream" />
      </div>
    </div>
  );
}

export function ChaosWheel({ state, round, view, me, act }: ModeProps) {
  const spinner = byPid(state, view.spinnerPid);
  const watcher = byPid(state, view.watcherPid);
  const isSpinner = view.myRole === 'spinner';
  const segments = (view.segments || []) as WheelSegment[];
  const [rotation, setRotation] = useState(0);
  const [transition, setTransition] = useState('none');
  const [spinDone, setSpinDone] = useState(true);
  const spinIdRef = useRef<string | null>(null);
  const [draft, setDraft] = useState('');
  useEffect(() => { setDraft(''); }, [view.prompt]);

  const step = view.step as string;
  const spin = view.spin as { id: string; startedAt: number; durationMs: number } | undefined;
  const segmentIndex = view.segmentIndex as number | undefined;
  const spinId = spin?.id ?? null;

  useEffect(() => {
    if (step !== 'challenge' || !spin || segmentIndex == null) return;
    if (spinIdRef.current === spin.id) return;
    spinIdRef.current = spin.id;
    const n = segments.length;
    const remaining = Math.max(0, spin.durationMs - (serverNow() - spin.startedAt));
    if (remaining <= 80 || n === 0) {
      setTransition('none');
      setRotation((prev) => targetRotation(prev, segmentIndex, n));
      setSpinDone(true);
      return;
    }
    setSpinDone(false);
    setTransition('none');
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setTransition(`transform ${remaining}ms cubic-bezier(0.12, 0.82, 0.2, 1)`);
        setRotation((prev) => targetRotation(prev, segmentIndex, n));
      });
    });
    const t = window.setTimeout(() => setSpinDone(true), remaining + 60);
    return () => { cancelAnimationFrame(raf1); cancelAnimationFrame(raf2); window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, spinId, segmentIndex]);

  const wheelVisible = step === 'spin' || step === 'challenge';
  const wheelEl = <div className={wheelVisible ? '' : 'hidden'}><Wheel segments={segments} rotation={rotation} transition={transition} /></div>;
  const turnLabel = `الدور ${view.turnIndex + 1} من ${view.totalTurns}`;

  if (step === 'spin') {
    return (
      <div className="space-y-4">
        <div className="text-center">
          <p className="text-[0.66rem] font-bold uppercase tracking-[0.18em] text-stone-800/40">{turnLabel}</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold">{isSpinner ? `دورك يا ${me.name}` : `${spinner.name} سيدير العجلة`}</h2>
        </div>
        {wheelEl}
        {isSpinner ? (
          <>
            <Btn variant="primary" size="lg" className="w-full animate-breathe" onClick={() => act({ type: 'spin' })}>أدر العجلة 🎡</Btn>
            <Btn variant="ghost" size="sm" className="w-full" onClick={() => act({ type: 'skip' })}>تخطي هذا الدور 🙈</Btn>
          </>
        ) : (
          <WaitingDots text={`${spinner.name} على وشك تدوير العجلة...`} />
        )}
      </div>
    );
  }

  const segment = view.segment as { label: string; emoji: string; color: string } | null;

  if (step === 'challenge') {
    return (
      <div className="space-y-4">
        {wheelEl}
        {!spinDone ? (
          <div className="text-center">
            <p className="animate-blink font-display text-xl font-extrabold">🎡 العجلة تختار...</p>
            <p className="mt-1 text-sm text-stone-800/50">لا تراجع الآن.</p>
          </div>
        ) : (
          <div className="animate-rise space-y-3">
            <div className="flex justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-display text-sm font-extrabold text-[#1a1530] shadow-lg" style={{ backgroundColor: segment?.color || '#f3c969' }}>
                {segment?.emoji} {segment?.label}
              </span>
            </div>
            <PromptCard label={isSpinner ? 'تحديك' : `تحدي ${spinner.name}`}>{view.prompt}</PromptCard>
            {isSpinner ? (
              <>
                <textarea value={draft} onChange={(e) => setDraft(e.target.value.slice(0, 300))} rows={2} placeholder="اختياري: اكتب ما حدث بعد التنفيذ..." className="w-full resize-none rounded-2xl border border-black/[0.08] bg-black/[0.04] px-3.5 py-3 text-[0.95rem] leading-relaxed text-stone-800 placeholder:text-stone-400 focus:border-black/[0.18] focus:outline-none" />
                <Btn variant="primary" size="lg" className="w-full" onClick={() => act({ type: 'done', text: draft.trim() })}>تم التنفيذ ✅</Btn>
                <Btn variant="ghost" size="sm" className="w-full" onClick={() => act({ type: 'skip' })}>تراجعت 🙈</Btn>
              </>
            ) : (
              <WaitingDots text={`بانتظار ${spinner.name}...`} />
            )}
          </div>
        )}
      </div>
    );
  }

  if (step === 'judge') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-display text-xs font-extrabold text-[#1a1530]" style={{ backgroundColor: segment?.color || '#f3c969' }}>{segment?.emoji} {segment?.label}</span>
          <span className="text-[0.66rem] font-bold tracking-[0.14em] text-stone-800/40">{turnLabel}</span>
        </div>
        <PromptCard label="طلبت العجلة">{view.prompt}</PromptCard>
        <EntryCard player={spinner} text={view.response?.text ?? ''} label="التنفيذ" />
        {!isSpinner ? (
          <div className="animate-rise space-y-3 rounded-3xl border border-black/[0.08] bg-black/[0.03] p-4">
            <p className="text-center font-display text-lg font-extrabold">قيّم الأداء يا {me.name}</p>
            <div className="grid grid-cols-3 gap-2">
              <Verdict emoji="🔥" label="أسطوري" pts="+2" tone="fire" onClick={() => act({ type: 'rate', rating: 2 })} />
              <Verdict emoji="😂" label="مضحك" pts="+1" tone="funny" onClick={() => act({ type: 'rate', rating: 1 })} />
              <Verdict emoji="😐" label="عادي" pts="+0" tone="meh" onClick={() => act({ type: 'rate', rating: 0 })} />
            </div>
          </div>
        ) : (
          <WaitingDots text={`بانتظار حكم ${watcher.name}...`} />
        )}
      </div>
    );
  }

  const rating = Number(view.rating);
  const cfg = rating >= 2
    ? { emoji: '🔥', tone: 'good' as const, title: 'أسطوري. العجلة أحسنت الاختيار.', sub: 'نقطتان مستحقتان.' }
    : rating === 1
      ? { emoji: '😂', tone: 'neutral' as const, title: 'مضحك ويحسب له.', sub: 'نقطة جميلة.' }
      : { emoji: '😐', tone: 'bad' as const, title: 'جمهور قاسٍ اليوم.', sub: 'لا نقاط هذه المرة.' };
  return (
    <div className="space-y-4">
      <ResultBanner tone={cfg.tone} emoji={cfg.emoji} title={cfg.title} subtitle={`${spinner.name} +${rating} · الحكم من ${watcher.name}`} />
      <PromptCard label={`${segment?.emoji || '🎡'} ${segment?.label || 'تحدٍ'}`}>{view.prompt}</PromptCard>
      <EntryCard player={spinner} text={view.response?.text ?? ''} label="التنفيذ" />
      <AutoBar endsAt={round.endsAt} startedAt={round.stepStartedAt} label={view.turnIndex + 1 < view.totalTurns ? 'الدور التالي' : 'ملخص الجولة'} />
    </div>
  );
}

function Verdict({ emoji, label, pts, tone, onClick }: { emoji: string; label: string; pts: string; tone: 'fire' | 'funny' | 'meh'; onClick: () => void }) {
  const tones = { fire: 'border-amber-300/40 bg-amber-300/10', funny: 'border-black/[0.10] bg-white/85', meh: 'border-black/[0.08] bg-white/70 opacity-80' };
  return (
    <button type="button" onClick={onClick} className={`flex touch-manipulation flex-col items-center gap-0.5 rounded-2xl border px-2 py-3 transition-all duration-150 active:scale-95 ${tones[tone]}`}>
      <span className="text-[1.7rem] leading-none">{emoji}</span>
      <span className="font-display text-sm font-extrabold leading-tight">{label}</span>
      <span className="text-[0.68rem] font-bold text-stone-800/55">{pts}</span>
    </button>
  );
}
