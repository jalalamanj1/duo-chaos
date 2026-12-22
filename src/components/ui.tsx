import { forwardRef, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react';
import { avatarUrl, isEmojiAvatar } from '../lib/modes';
import { cn, progressOf, useRemaining } from '../lib/utils';

interface BackdropProps {
  colors: [string, string];
  className?: string;
}

export function Backdrop({ colors, className }: BackdropProps) {
  const [a, b] = colors;
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      <div className="absolute inset-0 bg-[#fffaf5]" />
      <div
        className="absolute -top-28 -right-20 h-80 w-80 rounded-full blur-3xl animate-slow-float"
        style={{ background: `radial-gradient(circle at 30% 30%, ${a}, transparent 70%)`, opacity: 0.28 }}
      />
      <div
        className="absolute -bottom-24 -left-20 h-96 w-96 rounded-full blur-3xl animate-slow-float-alt"
        style={{ background: `radial-gradient(circle at 30% 30%, ${b}, transparent 72%)`, opacity: 0.22 }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.75),transparent_55%)]" />
    </div>
  );
}

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Btn = forwardRef<HTMLButtonElement, BtnProps>(function Btn(
  { className, variant = 'primary', size = 'md', loading, disabled, children, style, ...props },
  ref,
) {
  const base =
    'relative inline-flex touch-manipulation select-none items-center justify-center gap-2 whitespace-nowrap rounded-2xl font-display font-bold tracking-[0.01em] transition-all duration-200 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-45';
  const variants: Record<string, string> = {
    primary:
      'text-[#14161c] shadow-[0_10px_30px_rgba(0,0,0,0.2)] hover:brightness-105',
    secondary: 'border border-black/[0.10] bg-white/80 text-stone-800 hover:bg-white/92',
    soft: 'border border-black/[0.08] bg-white/75 text-stone-800/90 hover:bg-white/90',
    ghost: 'bg-transparent text-stone-800/60 hover:bg-white/80 hover:text-stone-800',
    danger: 'border border-red-400/25 bg-red-50 text-red-700 hover:bg-red-100',
  };
  const sizes: Record<string, string> = {
    sm: 'min-h-10 px-4 text-sm',
    md: 'min-h-12 px-5 text-[0.95rem]',
    lg: 'min-h-[3.4rem] px-6 text-base',
  };
  const primaryStyle: CSSProperties | undefined =
    variant === 'primary'
      ? {
          backgroundImage: 'linear-gradient(135deg, var(--accent-1, #ff7a59), var(--accent-2, #ffcc4d))',
          boxShadow: '0 12px 30px color-mix(in srgb, var(--accent-1, #ff7a59) 28%, transparent)',
          ...style,
        }
      : style;
  return (
    <button ref={ref} disabled={disabled || loading} className={cn(base, variants[variant], sizes[size], className)} style={primaryStyle} {...props}>
      {loading && (
        <span
          aria-hidden
          className={cn('absolute h-4 w-4 animate-spin rounded-full border-2', variant === 'primary' ? 'border-black/20 border-t-black/70' : 'border-stone-300 border-t-stone-700')}
          style={{ insetInlineStart: 14 }}
        />
      )}
      <span className={cn('inline-flex items-center gap-2', loading && 'opacity-0')}>{children}</span>
    </button>
  );
});

export function Avatar({ emoji, size = 'md', className, dim }: { emoji: string; size?: 'sm' | 'md' | 'lg' | 'xs'; className?: string; dim?: boolean }) {
  const sizes = { xs: 'h-7 w-7 text-sm', sm: 'h-9 w-9 text-lg', md: 'h-11 w-11 text-xl', lg: 'h-14 w-14 text-2xl' };
  const imgSizes = { xs: 'h-7 w-7', sm: 'h-9 w-9', md: 'h-11 w-11', lg: 'h-14 w-14' };
  const isImg = !isEmojiAvatar(emoji);
  return (
    <div
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-black/[0.08] bg-[#f3efe8]',
        imgSizes[size],
        dim && 'opacity-35 grayscale',
        className,
      )}
    >
      {isImg ? (
        <img src={avatarUrl(emoji)} alt="" className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <span className={cn('leading-none', sizes[size].split(' ').slice(2).join(' '))}>{emoji}</span>
      )}
    </div>
  );
}

export function Chip({ children, tone = 'default', className }: { children: ReactNode; tone?: 'default' | 'accent' | 'good' | 'warn'; className?: string }) {
  const tones = {
    default: 'border-black/[0.08] bg-white/80 text-stone-800/75',
    accent: 'border-transparent text-[#14161c]',
    good: 'border-emerald-500/20 bg-emerald-50 text-emerald-700',
    warn: 'border-amber-500/25 bg-amber-50 text-amber-800',
  };
  const style: CSSProperties | undefined =
    tone === 'accent' ? { background: 'linear-gradient(135deg, var(--accent-1, #d7b36a), var(--accent-2, #f0d79a))' } : undefined;
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[0.7rem] font-bold tracking-[0.01em]', tones[tone], className)} style={style}>
      {children}
    </span>
  );
}

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('text-[0.68rem] font-bold uppercase tracking-[0.18em] text-stone-800/45', className)}>{children}</p>;
}

export function TimerBar({ endsAt, startedAt, className, label = 'الوقت' }: { endsAt: number | null; startedAt: number | null; className?: string; label?: string }) {
  const remaining = useRemaining(endsAt, 100);
  if (!endsAt || !startedAt) {
    return (
      <div className={cn('flex items-center gap-3 rounded-2xl border border-black/[0.08] bg-white/80 px-3 py-2.5', className)}>
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/[0.08] bg-[#f7f4ef]">
          <span className="text-[10px] font-bold text-stone-400">∞</span>
        </div>
        <div className="min-w-0">
          <p className="text-[0.68rem] font-semibold text-stone-500">{label}</p>
          <p className="text-sm font-bold text-stone-700">بدون وقت محدد</p>
        </div>
      </div>
    );
  }
  const total = Math.max(1, endsAt - startedAt);
  const pct = Math.max(0, Math.min(1, remaining / total));
  const secs = Math.max(0, Math.ceil(remaining / 1000));
  const danger = remaining <= 5000;
  const warn = remaining <= 10000;
  const ring = danger ? '#e05a5a' : warn ? '#e2a23b' : '#d69a3a';
  const track = danger ? 'rgba(224,90,90,0.12)' : warn ? 'rgba(226,162,59,0.12)' : 'rgba(214,154,58,0.12)';
  const size = 52;
  const stroke = 4.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = c * pct;
  return (
    <div className={cn('flex items-center gap-3 rounded-2xl border border-black/[0.08] bg-white/85 px-3 py-2.5 shadow-[0_6px_18px_rgba(0,0,0,0.04)]', className)}>
      <div className="relative flex h-[52px] w-[52px] shrink-0 items-center justify-center">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90">
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
          <circle
            cx={size/2}
            cy={size/2}
            r={r}
            fill="none"
            stroke={ring}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${c - dash}`}
            style={{ transition: 'stroke-dasharray 100ms linear, stroke 200ms ease' }}
          />
        </svg>
        <div className="absolute inset-[5px] rounded-full border border-black/[0.05] bg-[#fcfaf7]" />
        <div className="relative flex flex-col items-center justify-center">
          <span className={cn('font-display text-[1.05rem] font-extrabold leading-none tabular-nums', danger ? 'text-red-600' : 'text-stone-800')}>
            {secs}
          </span>
          <span className="mt-0.5 text-[0.5rem] font-bold text-stone-400">ث</span>
        </div>
        <span
          aria-hidden
          className="absolute top-1/2 left-1/2 h-[18px] w-[2px] origin-bottom rounded-full"
          style={{
            background: ring,
            transform: `translate(-50%, -100%) rotate(${pct * 360}deg)`,
            transition: 'transform 100ms linear, background 200ms ease',
            opacity: 0.85,
          }}
        />
        <span aria-hidden className="absolute h-1.5 w-1.5 rounded-full" style={{ background: ring }} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[0.68rem] font-semibold text-stone-500">{label}</p>
        <p className={cn('text-sm font-bold', danger ? 'text-red-600' : 'text-stone-800')}>
          {secs > 0 ? 'الوقت يمشي...' : 'انتهى الوقت'}
        </p>
      </div>
      <div className={cn('shrink-0 rounded-xl px-2.5 py-1.5 text-xs font-extrabold tabular-nums', danger ? 'bg-red-50 text-red-600' : warn ? 'bg-amber-50 text-amber-700' : 'bg-orange-50 text-orange-700')}>
        {secs > 0 ? `${secs}ث` : '0'}
      </div>
    </div>
  );
}

export function Card({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={cn('rounded-3xl border border-black/[0.08] bg-white/80 p-4 shadow-[0_8px_30px_rgba(0,0,0,0.12)]', className)} style={style}>
      {children}
    </div>
  );
}

export function WaitingDots({ text = 'بانتظار الطرف الآخر', className }: { text?: string; className?: string }) {
  return (
    <div className={cn('flex items-center justify-center gap-2 text-sm text-stone-800/60', className)}>
      <span className="inline-flex gap-1">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cream/55 [animation-delay:0ms]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cream/55 [animation-delay:120ms]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cream/55 [animation-delay:240ms]" />
      </span>
      <span className="font-medium">{text}</span>
    </div>
  );
}

export function EmptySeat({ label = 'بانتظار انضمام صديقك…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-dashed border-black/[0.10] bg-white/70 p-3 text-stone-800/45">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-dashed border-black/[0.14] bg-white/70 text-lg">؟</div>
      <div className="min-w-0">
        <p className="truncate font-display text-sm font-semibold">{label}</p>
        <p className="text-xs text-stone-800/35">شارك الرمز أو الرابط</p>
      </div>
    </div>
  );
}

export function PlayerPill({
  name,
  avatar,
  score,
  isYou,
  connected,
  active,
  highlight,
}: {
  name: string;
  avatar: string;
  score: number;
  isYou?: boolean;
  connected?: boolean;
  active?: boolean;
  highlight?: 'good' | 'bad' | null;
}) {
  return (
    <div
      className={cn(
        'relative flex items-center gap-3 rounded-2xl border p-3 transition-all',
        active ? 'border-black/[0.14] bg-white/92' : 'border-black/[0.08] bg-white/75',
        highlight === 'good' && 'border-emerald-400/30 bg-emerald-400/10',
        highlight === 'bad' && 'opacity-70',
      )}
    >
      <div className="relative">
        <Avatar emoji={avatar} size="md" dim={connected === false} />
        {connected !== undefined && (
          <span
            className={cn('absolute -bottom-0.5 -left-0.5 h-3 w-3 rounded-full border-2 border-white', connected ? 'bg-emerald-400' : 'bg-amber-400')}
            title={connected ? 'متصل' : 'غير متصل'}
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate font-display text-[0.95rem] font-bold">{name}</p>
          {isYou && <span className="shrink-0 rounded-md bg-black/[0.04] px-1.5 py-0.5 text-[0.58rem] font-bold uppercase tracking-wide text-stone-800/60">أنت</span>}
        </div>
        <p className="text-xs text-stone-800/45">{connected === false ? 'بانتظار إعادة الاتصال…' : 'جاهز للفوضى'}</p>
      </div>
      <div className="shrink-0 text-left">
        <p className="font-display text-2xl font-extrabold leading-none tabular-nums">{score}</p>
        <p className="mt-0.5 text-[0.58rem] font-bold uppercase tracking-[0.14em] text-stone-800/35">نقطة</p>
      </div>
    </div>
  );
}

export function OptionCard({
  label,
  letter,
  state = 'idle',
  disabled,
  onClick,
  footer,
  className,
}: {
  label: ReactNode;
  letter?: string;
  selected?: boolean;
  state?: 'idle' | 'selected' | 'correct' | 'wrong' | 'dim' | 'muted';
  disabled?: boolean;
  onClick?: () => void;
  footer?: ReactNode;
  className?: string;
}) {
  const styles: Record<string, string> = {
    idle: 'border-black/[0.08] bg-white/80 hover:bg-white/90 hover:border-black/[0.14]',
    selected: 'border-[color:var(--accent-1,#d7b36a)] bg-white/95 shadow-[0_0_0_1px_var(--accent-1,#d7b36a),0_10px_30px_rgba(0,0,0,0.16)]',
    correct: 'border-emerald-400/50 bg-emerald-400/10',
    wrong: 'border-red-400/35 bg-red-400/[0.07] opacity-75',
    dim: 'border-black/[0.05] bg-white/60 opacity-45',
    muted: 'border-black/[0.08] bg-white/70 opacity-55',
  };
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'group relative flex w-full touch-manipulation items-center gap-3 rounded-2xl border p-4 text-right transition-all duration-200 active:scale-[0.99] disabled:cursor-default',
        styles[state],
        className,
      )}
    >
      {letter && (
        <span
          className={cn(
            'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold',
            state === 'selected' ? 'bg-[#d69a3a] text-stone-900' : 'bg-white/90 text-stone-800/55',
          )}
        >
          {letter}
        </span>
      )}
      <span className="min-w-0 flex-1 font-display text-[0.98rem] font-semibold leading-snug">{label}</span>
      {footer && <span className="shrink-0">{footer}</span>}
    </button>
  );
}

export function ResultBanner({
  tone,
  emoji,
  title,
  subtitle,
  className,
}: {
  tone: 'good' | 'bad' | 'neutral' | 'fire';
  emoji: string;
  title: string;
  subtitle?: string;
  className?: string;
}) {
  const tones = {
    good: 'border-emerald-400/25 bg-emerald-400/10',
    bad: 'border-black/[0.08] bg-white/80',
    neutral: 'border-black/[0.08] bg-white/80',
    fire: 'border-amber-300/25 bg-gradient-to-b from-amber-300/10 to-rose-400/10',
  };
  return (
    <div className={cn('animate-pop rounded-3xl border px-4 py-4 text-center', tones[tone], className)}>
      <div className="mb-2 text-4xl leading-none">{emoji}</div>
      <p className="font-display text-xl font-extrabold leading-tight">{title}</p>
      {subtitle && <p className="mt-1 text-sm text-stone-800/65">{subtitle}</p>}
    </div>
  );
}

export function ErrorNote({ children, className }: { children: ReactNode; className?: string }) {
  if (!children) return null;
  return <div className={cn('rounded-xl border border-red-400/25 bg-red-400/10 px-3 py-2 text-sm font-medium text-red-700', className)}>{children}</div>;
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn('h-px w-full bg-gradient-to-l from-transparent via-white/15 to-transparent', className)} />;
}

export function AutoBar({
  endsAt,
  startedAt,
  label = 'التالي',
  className,
}: {
  endsAt: number | null;
  startedAt: number | null;
  label?: string;
  className?: string;
}) {
  const remaining = useRemaining(endsAt, 100);
  if (!endsAt || !startedAt) return null;
  const total = Math.max(1, endsAt - startedAt);
  const pct = progressOf(remaining, total);
  const secs = Math.max(0, Math.ceil(remaining / 1000));
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between text-[0.68rem] font-semibold tracking-wide text-stone-800/45">
        <span>{label}</span>
        <span className="tabular-nums">{secs}ث</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/90">
        <div className="h-full rounded-full bg-gradient-to-l from-[var(--accent-1,#d7b36a)] to-[var(--accent-2,#8fd3b6)] transition-[width] duration-100 ease-linear" style={{ width: `${pct * 100}%` }} />
      </div>
    </div>
  );
}
