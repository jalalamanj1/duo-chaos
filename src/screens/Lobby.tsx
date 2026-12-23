import { useState } from 'react';
import { emitAck } from '../lib/socket';
import { cn } from '../lib/utils';
import type { RoomState } from '../types';
import { Avatar, Backdrop, Btn, Card, ErrorNote, SectionLabel } from '../components/ui';

interface LobbyProps {
  state: RoomState;
  connected: boolean;
  onLeave: () => void;
}

export function Lobby({ state, connected }: LobbyProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isHost = state.hostPid === state.you;
  const everyoneReady = state.players.length === 2 && state.players.every((p) => p.ready);
  const canStart = isHost && everyoneReady;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(state.code);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = state.code;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  async function start() {
    if (!canStart || busy) return;
    setBusy(true);
    setError(null);
    const res = await emitAck('game:start');
    setBusy(false);
    if (!res.ok) setError(res.error);
  }

  const slot1 = state.players[0] || null;
  const slot2 = state.players[1] || null;

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#f7f7f8] text-stone-800">
      <Backdrop colors={['#2f6fed', '#2f6fed']} />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-5 pt-safe pb-safe">
        {!connected && (
          <div className="animate-slide-in fixed inset-x-0 top-0 z-50 bg-amber-200 px-4 py-2 text-center text-xs font-bold text-amber-950">
            انقطع الاتصال — جارٍ إعادة الاتصال...
          </div>
        )}

        <main className="flex flex-1 flex-col justify-center gap-5 py-8">
          <div className="text-center">
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-stone-400">الغرفة</p>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-stone-900">بانتظار اللاعب الثاني</h1>
          </div>

          <section className="space-y-3">
            <SectionLabel>اللاعبان</SectionLabel>
            <div className="grid grid-cols-2 gap-3">
              {[slot1, slot2].map((p, i) => (
                p ? (
                  <div key={p.pid} className={cn('flex flex-col items-center gap-2 rounded-3xl border bg-white p-4 text-center', p.pid === state.you ? 'border-[#2f6fed]/25' : 'border-black/[0.08]')}>
                    <Avatar emoji={p.avatar} size="lg" />
                    <div className="min-w-0 w-full">
                      <p className="truncate font-display text-sm font-extrabold text-stone-900">{p.name}</p>
                      <p className="mt-1 text-[0.7rem] font-semibold text-emerald-700">جاهز</p>
                    </div>
                  </div>
                ) : (
                  <div key={i} className="flex min-h-[132px] flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-black/[0.12] bg-white/60 p-4 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-black/[0.12] bg-white text-lg text-stone-300">+</div>
                    <p className="text-sm font-semibold text-stone-400">مكان فارغ</p>
                  </div>
                )
              ))}
            </div>
          </section>

          <Card className="space-y-3">
            <div className="text-center">
              <SectionLabel>رمز الغرفة</SectionLabel>
              <p className="mt-2 font-display text-[2.4rem] font-extrabold tracking-[0.22em] text-stone-900" dir="ltr">{state.code}</p>
            </div>
            <Btn variant="secondary" size="md" className="w-full" onClick={copyCode}>{copied ? 'تم النسخ ✓' : 'نسخ الرمز'}</Btn>
          </Card>

          <div className="space-y-2.5 pt-1">
            <ErrorNote>{error}</ErrorNote>
            {isHost ? (
              <Btn variant={canStart ? 'primary' : 'soft'} size="lg" className="w-full" onClick={start} loading={busy} disabled={!canStart || busy}>
                {busy ? 'جارٍ البدء...' : 'ابدأ اللعبة'}
              </Btn>
            ) : (
              <div className="rounded-2xl border border-black/[0.08] bg-white/80 px-4 py-3.5 text-center text-sm text-stone-500">
                {everyoneReady ? <span className="animate-pulse-soft font-semibold text-stone-800">بانتظار المضيف ليبدأ اللعبة...</span> : 'بانتظار انضمام اللاعب الثاني...'}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
