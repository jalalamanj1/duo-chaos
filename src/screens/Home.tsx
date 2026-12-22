import { useEffect, useState } from 'react';
import { AVATARS } from '../lib/modes';
import { cn } from '../lib/utils';
import type { Profile } from '../types';
import { Backdrop, Btn, Card, ErrorNote, SectionLabel } from '../components/ui';

interface HomeProps {
  connected: boolean;
  inviteCode: string | null;
  notice: string | null;
  profile: Profile;
  onProfileChange: (p: Profile) => void;
  onCreate: (name: string, avatar: string) => Promise<string | null>;
  onJoin: (code: string, name: string, avatar: string) => Promise<string | null>;
  onDismissInvite: () => void;
}

export function Home({ connected, inviteCode, notice, profile, onProfileChange, onCreate, onJoin, onDismissInvite }: HomeProps) {
  const [name, setName] = useState(profile.name);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [code, setCode] = useState('');
  const [joinOpen, setJoinOpen] = useState(false);
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (notice) setError(notice);
  }, [notice]);

  useEffect(() => {
    if (inviteCode) {
      setCode(inviteCode);
      setJoinOpen(false);
    }
  }, [inviteCode]);

  function updateName(v: string) {
    const cleaned = v.replace(/\s+/g, ' ').slice(0, 16);
    setName(cleaned);
    onProfileChange({ name: cleaned, avatar });
  }
  function updateAvatar(a: string) {
    setAvatar(a);
    onProfileChange({ name, avatar: a });
  }

  function validate(): string | null {
    if (!name.trim()) return 'اكتب اسماً مستعاراً أولاً — سيظهر في اللعبة.';
    return null;
  }

  async function handleCreate() {
    const v = validate();
    if (v) return setError(v);
    setError(null);
    setBusy('create');
    const err = await onCreate(name.trim(), avatar);
    setBusy(null);
    if (err) setError(err);
  }

  async function handleJoin() {
    const v = validate();
    if (v) return setError(v);
    const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length !== 4) return setError('رمز الغرفة يتكون من 4 أحرف/أرقام.');
    setError(null);
    setBusy('join');
    const err = await onJoin(clean, name.trim(), avatar);
    setBusy(null);
    if (err) setError(err);
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-ink text-cream">
      <Backdrop colors={['#d7b36a', '#8fd3b6']} />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-safe pb-safe">
        {!connected && (
          <div className="animate-slide-in fixed inset-x-0 top-0 z-50 bg-amber-300 px-4 py-2 text-center text-xs font-bold text-amber-950">
            جارٍ الاتصال بالخادم...
          </div>
        )}

        <header className="pt-12 text-center">
          <p className="mb-3 text-[0.72rem] font-semibold tracking-[0.28em] text-cream/35" dir="ltr">DUO PARTY GAME</p>
          <h1 className="font-display text-[4.2rem] font-extrabold leading-[0.86] tracking-tight">
            <span className="block text-cream/95">ديو</span>
            <span className="block bg-gradient-to-l from-[#d7b36a] via-[#f0d79a] to-[#8fd3b6] bg-clip-text pb-2 text-transparent">كايوس</span>
          </h1>
          <div className="mx-auto mt-4 h-px w-16 bg-gradient-to-l from-transparent via-white/25 to-transparent" />
          <p className="mt-4 text-[0.98rem] font-medium text-cream/55">صديقان. هاتفان. فوضى واحدة.</p>
        </header>

        <main className="mt-8 space-y-4">
          <section className="rounded-3xl border border-white/10 bg-white/[0.055] p-4 backdrop-blur-md shadow-[0_10px_40px_rgba(0,0,0,0.16)]">
            <SectionLabel>اختر هويتك</SectionLabel>
            <input
              value={name}
              onChange={(e) => updateName(e.target.value)}
              placeholder="اسمك المستعار"
              maxLength={16}
              autoComplete="nickname"
              className="mt-2 w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3.5 text-base text-cream outline-none placeholder:text-cream/25 focus:border-[rgba(215,179,106,0.7)]"
            />
            <div className="mt-4 flex items-center justify-between">
              <SectionLabel>اختر الأفاتار</SectionLabel>
              <span className="text-xs text-cream/35">اضغط للاختيار</span>
            </div>
            <div className="mt-2 grid grid-cols-8 gap-2">
              {AVATARS.map((a) => {
                const selected = a === avatar;
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => updateAvatar(a)}
                    className={cn(
                      'flex aspect-square items-center justify-center rounded-xl text-xl transition-all duration-150 active:scale-95',
                      selected ? 'bg-white/15 ring-2 ring-[#d7b36a] ring-offset-2 ring-offset-[#12142a] scale-105' : 'bg-white/[0.04] hover:bg-white/[0.09]',
                    )}
                    aria-label={`اختر الأفاتار ${a}`}
                    aria-pressed={selected}
                  >
                    {a}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-3">
            {inviteCode && !joinOpen && (
              <Card className="space-y-3 border-[#d7b36a]/30 bg-[#d7b36a]/[0.08]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-lg font-extrabold">لديك دعوة للانضمام</p>
                    <p className="mt-0.5 text-sm text-cream/60">صديقك جهّز لك مقعداً في الغرفة.</p>
                  </div>
                  <span className="rounded-xl bg-white/10 px-3 py-1.5 font-display text-lg font-extrabold tracking-[0.2em]" dir="ltr">{inviteCode}</span>
                </div>
                <Btn variant="primary" size="lg" className="w-full" onClick={handleJoin} loading={busy === 'join'} disabled={busy !== null}>
                  {busy === 'join' ? 'جارٍ الانضمام...' : `انضم إلى الغرفة ${code || ''}`}
                </Btn>
                <button type="button" className="w-full text-center text-xs font-semibold text-cream/45 underline decoration-white/15 underline-offset-4" onClick={() => { onDismissInvite(); setCode(''); setError(null); }}>
                  ابدأ غرفة خاصة بي بدلاً من ذلك
                </button>
              </Card>
            )}

            {(!inviteCode || joinOpen) && (
              <>
                <Btn variant="primary" size="lg" className="w-full" onClick={handleCreate} loading={busy === 'create'} disabled={busy !== null}>
                  {busy === 'create' ? 'جارٍ إنشاء الغرفة...' : 'إنشاء غرفة خاصة 🎪'}
                </Btn>
                <Btn variant="soft" size="lg" className="w-full" onClick={() => { setJoinOpen(true); setError(null); }} disabled={busy !== null}>
                  لدي رمز غرفة
                </Btn>
              </>
            )}

            {joinOpen && !inviteCode && (
              <Card className="animate-rise space-y-3">
                <div>
                  <SectionLabel>رمز الغرفة</SectionLabel>
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4))}
                    placeholder="ABCD"
                    maxLength={4}
                    dir="ltr"
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    className="mt-2 w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3.5 text-center font-display text-2xl font-extrabold tracking-[0.35em] text-cream outline-none placeholder:text-cream/20 focus:border-[rgba(215,179,106,0.7)]"
                  />
                </div>
                <Btn variant="primary" size="md" className="w-full" onClick={handleJoin} loading={busy === 'join'} disabled={busy !== null || code.trim().length !== 4}>
                  {busy === 'join' ? 'جارٍ الانضمام...' : 'انضم الآن'}
                </Btn>
              </Card>
            )}

            <ErrorNote>{error}</ErrorNote>
            {!connected && <p className="text-center text-xs text-cream/40">نحاول الاتصال بالخادم… إذا استمر الأمر تأكد أن الخادم يعمل.</p>}
          </section>


        </main>

        <footer className="mt-auto pt-8 pb-2 text-center text-[0.7rem] text-cream/25">صُممت للجلسات القصيرة والضحك السريع.</footer>
      </div>
    </div>
  );
}
