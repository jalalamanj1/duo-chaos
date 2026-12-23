import { useEffect, useState } from 'react';
import { AVATARS, avatarUrl } from '../lib/modes';
import { cn } from '../lib/utils';
import type { Profile } from '../types';
import { Backdrop, Btn, Card, ErrorNote, SectionLabel } from '../components/ui';

const SPLASH_KEY = 'duo_chaos_splash_seen';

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
  const [screen, setScreen] = useState<'home' | 'join'>('home');
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState(() => {
    try { return !sessionStorage.getItem(SPLASH_KEY); } catch { return true; }
  });

  useEffect(() => {
    if (!showSplash) return;
    const t = window.setTimeout(() => {
      try { sessionStorage.setItem(SPLASH_KEY, '1'); } catch {}
      setShowSplash(false);
    }, 1800);
    return () => window.clearTimeout(t);
  }, [showSplash]);

  useEffect(() => {
    if (notice) setError(notice);
  }, [notice]);

  useEffect(() => {
    if (inviteCode) {
      setCode(inviteCode);
      setScreen('join');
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
    if (!name.trim()) return 'اكتب اسمك المستعار أولاً - هذا أهم شيء.';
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

  if (showSplash) {
    return (
      <div className="relative min-h-dvh overflow-hidden bg-[#fffaf5] text-stone-800">
        <Backdrop colors={['#ff7a59', '#6c8dff']} />
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <span className="absolute top-[14%] left-[10%] text-4xl animate-floaty">🎉</span>
          <span className="absolute top-[18%] right-[12%] text-3xl animate-floaty [animation-delay:300ms]">⚡</span>
          <span className="absolute bottom-[18%] left-[14%] text-3xl animate-floaty [animation-delay:700ms]">😂</span>
          <span className="absolute bottom-[16%] right-[10%] text-4xl animate-floaty [animation-delay:500ms]">🎮</span>
        </div>
        <div className="relative mx-auto flex min-h-dvh w-full max-w-[440px] flex-col items-center justify-center px-5 text-center">
          <div className="animate-rise">
            <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/80 px-4 py-2 text-sm font-bold text-stone-700 shadow-sm">
              <span>🎪</span><span>جاهزين للفوضى؟</span>
            </div>
            <h1 className="font-display text-[5rem] font-extrabold leading-[0.86] tracking-tight">
              <span className="block text-stone-800">ديو</span>
              <span className="block bg-gradient-to-l from-[#ff7a59] via-[#ffcc4d] to-[#6c8dff] bg-clip-text pb-3 text-transparent">كايوس</span>
            </h1>
            <p className="mt-3 text-[1.05rem] font-semibold text-stone-600">هاتفان. فوضى واحدة.</p>
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'join') {
    return (
      <div className="relative min-h-dvh overflow-hidden bg-[#fffaf5] text-stone-800">
        <Backdrop colors={['#ff7a59', '#6c8dff']} />
        <div className="relative mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-5 pt-safe pb-safe">
          {!connected && (
            <div className="animate-slide-in fixed inset-x-0 top-0 z-50 bg-amber-200 px-4 py-2 text-center text-xs font-bold text-amber-950">
              جارٍ الاتصال بالخادم...
            </div>
          )}

          <div className="pt-5">
            <button
              type="button"
              onClick={() => { setScreen('home'); setError(null); if (inviteCode) { onDismissInvite(); setCode(''); } }}
              className="rounded-xl px-2 py-1 text-sm font-semibold text-stone-500 transition hover:text-stone-800"
            >
              رجوع
            </button>
          </div>

          <main className="flex flex-1 flex-col justify-center pb-10">
            <Card className="space-y-4">
              <div className="text-center">
                <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-stone-400">الانضمام</p>
                <h2 className="mt-2 font-display text-2xl font-extrabold text-stone-800">أدخل رمز الغرفة</h2>
                <p className="mt-2 text-sm text-stone-500">اكتب الرمز المكوّن من 4 أحرف ثم اضغط دخول.</p>
              </div>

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
                  className="mt-2 w-full rounded-2xl border border-black/[0.08] bg-black/[0.03] px-4 py-4 text-center font-display text-2xl font-extrabold tracking-[0.35em] text-stone-800 outline-none placeholder:text-stone-400 focus:border-[#ff7a59]/60"
                />
              </div>

              <ErrorNote>{error}</ErrorNote>

              <Btn variant="primary" size="lg" className="w-full" onClick={handleJoin} loading={busy === 'join'} disabled={busy !== null || code.trim().length !== 4}>
                {busy === 'join' ? 'جارٍ الانضمام...' : 'دخول الغرفة'}
              </Btn>
            </Card>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#fffaf5] text-stone-800">
      <Backdrop colors={['#ff7a59', '#6c8dff']} />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-5 pt-safe pb-safe">
        {!connected && (
          <div className="animate-slide-in fixed inset-x-0 top-0 z-50 bg-amber-200 px-4 py-2 text-center text-xs font-bold text-amber-950">
            جارٍ الاتصال بالخادم...
          </div>
        )}

        <main className="mt-10 space-y-4 pb-6">
          <section className="rounded-3xl border border-black/[0.08] bg-white/85 p-4 backdrop-blur-md shadow-[0_10px_40px_rgba(0,0,0,0.16)]">
            <SectionLabel>اختر هويتك</SectionLabel>
            <input
              value={name}
              onChange={(e) => updateName(e.target.value)}
              placeholder="اسمك المستعار"
              maxLength={16}
              autoComplete="nickname"
              className="mt-2 w-full rounded-2xl border border-black/[0.08] bg-black/[0.03] px-4 py-3.5 text-base text-stone-800 outline-none placeholder:text-stone-400 focus:border-[#ff7a59]/60"
            />
            <div className="mt-4 flex items-center justify-between">
              <SectionLabel>اختر الأفاتار</SectionLabel>
              <span className="text-xs text-stone-800/35">اضغط للاختيار</span>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-2.5">
              {AVATARS.map((a) => {
                const selected = a === avatar;
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => updateAvatar(a)}
                    className={cn(
                      'relative aspect-square overflow-hidden rounded-2xl border transition-all duration-150 active:scale-95',
                      selected
                        ? 'border-[#ff7a59] ring-2 ring-[#ff7a59]/70 ring-offset-2 ring-offset-white shadow-[0_6px_18px_rgba(214,154,58,0.22)] scale-[1.02]'
                        : 'border-black/[0.08] bg-[#f7f4ef] hover:border-black/[0.16] hover:bg-white',
                    )}
                    aria-label={`اختر شخصية ${a}`}
                    aria-pressed={selected}
                  >
                    <img src={avatarUrl(a)} alt="" className="h-full w-full object-cover" loading="lazy" />
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-3">
            <Btn variant="primary" size="lg" className="w-full" onClick={handleCreate} loading={busy === 'create'} disabled={busy !== null}>
              {busy === 'create' ? 'جارٍ تجهيز الغرفة...' : 'إنشاء غرفة خاصة 🎪'}
            </Btn>
            <Btn variant="soft" size="lg" className="w-full" onClick={() => { setScreen('join'); setError(null); }} disabled={busy !== null}>
              لدي رمز غرفة
            </Btn>

            <ErrorNote>{error}</ErrorNote>
            {!connected && <p className="text-center text-xs text-stone-800/40">نحاول الاتصال بالخادم. إذا تأخر الأمر قليلاً قد يكون السيرفر يفيق.</p>}
          </section>

        </main>

        <footer className="mt-auto pt-8 pb-2 text-center text-[0.7rem] text-stone-800/25">صُممت للجلسات القصيرة والضحك السريع.</footer>
      </div>
    </div>
  );
}
