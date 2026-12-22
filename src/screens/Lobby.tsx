import { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { emitAck } from '../lib/socket';
import { cn } from '../lib/utils';
import type { RoomState } from '../types';
import { Avatar, Backdrop, Btn, Card, Chip, EmptySeat, ErrorNote, SectionLabel } from '../components/ui';

interface LobbyProps {
  state: RoomState;
  connected: boolean;
  onLeave: () => void;
}

export function Lobby({ state, connected, onLeave }: LobbyProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  const [showQr, setShowQr] = useState(false);

  const me = state.players.find((p) => p.pid === state.you) || null;
  const other = state.players.find((p) => p.pid !== state.you) || null;
  const isHost = state.hostPid === state.you;
  const everyoneReady = state.players.length === 2 && state.players.every((p) => p.ready);
  const canStart = isHost && everyoneReady;

  const inviteUrl = useMemo(() => {
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('room', state.code);
    return url.toString();
  }, [state.code]);

  async function copy(text: string, kind: 'code' | 'link') {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(kind);
    window.setTimeout(() => setCopied((k) => (k === kind ? null : k)), 1600);
  }

  async function share() {
    const data = { title: 'ديو كايوس', text: `انضم إلي في ديو كايوس! الرمز: ${state.code}`, url: inviteUrl };
    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch {
        /* user cancelled or unsupported */
      }
    }
    await copy(inviteUrl, 'link');
  }

  async function toggleReady() {
    if (!me || busy) return;
    setBusy('ready');
    setError(null);
    const res = await emitAck('player:ready', { ready: !me.ready });
    setBusy(null);
    if (!res.ok) setError(res.error);
  }

  async function start() {
    if (!canStart || busy) return;
    setBusy('start');
    setError(null);
    const res = await emitAck('game:start');
    setBusy(null);
    if (!res.ok) setError(res.error);
  }

  function leave() {
    if (window.confirm('مغادرة الغرفة؟')) onLeave();
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#f6f3ee] text-stone-800">
      <Backdrop colors={['#d7b36a', '#8fd3b6']} />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-safe pb-safe">
        {!connected && (
          <div className="animate-slide-in fixed inset-x-0 top-0 z-50 bg-amber-300 px-4 py-2 text-center text-xs font-bold text-amber-950">
            انقطع الاتصال — جارٍ إعادة الاتصال...
          </div>
        )}

        <div className="flex items-center justify-between py-4">
          <button type="button" onClick={leave} className="rounded-xl px-2 py-1 text-sm font-semibold text-stone-800/55 transition hover:text-stone-800">خروج</button>
          <Chip tone="good">مباشر</Chip>
        </div>



        <main className="mt-6 space-y-4">
          <Card className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <SectionLabel>رمز الغرفة</SectionLabel>
                <p className="mt-2 font-display text-[2.4rem] font-extrabold tracking-[0.22em] text-stone-800" dir="ltr">{state.code}</p>
              </div>
              <button type="button" onClick={() => setShowQr((v) => !v)} className="rounded-2xl border border-black/[0.08] bg-white/80 px-3 py-2 text-xs font-semibold text-stone-800/70 hover:bg-white/92">
                {showQr ? 'إخفاء QR' : 'عرض QR'}
              </button>
            </div>

            {showQr && (
              <div className="animate-pop flex justify-center rounded-2xl bg-white p-4">
                <QRCodeSVG value={inviteUrl} size={170} bgColor="#ffffff" fgColor="#1a1d24" level="M" includeMargin={false} />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <Btn variant="secondary" size="md" onClick={() => copy(state.code, 'code')}>{copied === 'code' ? 'تم النسخ ✓' : 'نسخ الرمز'}</Btn>
              <Btn variant="secondary" size="md" onClick={share}>مشاركة الرابط</Btn>
            </div>
            <button type="button" onClick={() => copy(inviteUrl, 'link')} className="w-full text-center text-xs font-semibold text-stone-800/45 underline decoration-stone-300 underline-offset-4">
              {copied === 'link' ? 'تم نسخ الرابط ✓' : 'نسخ رابط الدعوة'}
            </button>
          </Card>

          <section className="space-y-2.5">
            <SectionLabel>اللاعبان</SectionLabel>
            {state.players.map((p) => {
              const isMe = p.pid === state.you;
              return (
                <div key={p.pid} className={cn('flex items-center gap-3 rounded-2xl border p-3', isMe ? 'border-black/[0.10] bg-white/90' : 'border-black/[0.08] bg-white/75')}>
                  <Avatar emoji={p.avatar} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate font-display text-base font-extrabold">{p.name}</p>
                      {p.pid === state.hostPid && <span className="rounded-md bg-amber-300/15 px-1.5 py-0.5 text-[0.6rem] font-bold text-amber-200">المضيف</span>}
                      {isMe && <span className="rounded-md bg-black/[0.04] px-1.5 py-0.5 text-[0.6rem] font-bold text-stone-800/60">أنت</span>}
                    </div>
                    <p className={cn('mt-0.5 text-xs font-semibold', p.ready ? 'text-emerald-300' : 'text-stone-800/40')}>{p.ready ? 'جاهز للبدء' : 'لم يجهز بعد'}</p>
                  </div>
                  <span className={cn('flex h-9 w-9 items-center justify-center rounded-xl text-base', p.ready ? 'bg-emerald-400/15 text-emerald-300' : 'bg-white/80 text-stone-800/25')}>{p.ready ? '✓' : '•'}</span>
                </div>
              );
            })}
            {!other && <EmptySeat label="بانتظار صديقك..." />}
          </section>





          <div className="space-y-2.5 pb-2 pt-1">
            <ErrorNote>{error}</ErrorNote>
            <Btn variant={me?.ready ? 'secondary' : 'primary'} size="lg" className="w-full" onClick={toggleReady} loading={busy === 'ready'} disabled={!me || busy !== null}>
              {me?.ready ? 'إلغاء الجاهزية' : 'أنا جاهز 🔥'}
            </Btn>
            {isHost ? (
              <Btn variant={canStart ? 'primary' : 'soft'} size="lg" className="w-full" onClick={start} loading={busy === 'start'} disabled={!canStart || busy !== null}>
                {busy === 'start' ? 'جارٍ البدء...' : everyoneReady ? 'ابدأ الفوضى 🚀' : 'بانتظار جاهزية اللاعبَين'}
              </Btn>
            ) : (
              <div className="rounded-2xl border border-black/[0.08] bg-white/75 px-4 py-3.5 text-center text-sm text-stone-800/55">
                {everyoneReady ? <span className="animate-pulse-soft font-semibold text-stone-800/80">المضيف سيبدأ اللعبة الآن...</span> : 'عندما يصبح اللاعبان جاهزين، سيبدأ المضيف الجولة.'}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
