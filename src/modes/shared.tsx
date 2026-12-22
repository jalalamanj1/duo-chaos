import type { ReactNode } from 'react';
import type { Player, RoomState, RoundState } from '../types';
import { Avatar } from '../components/ui';
import { avatarUrl, isEmojiAvatar } from '../lib/modes';
import { cn } from '../lib/utils';

export interface ModeProps {
  state: RoomState;
  round: RoundState;
  view: any;
  me: Player;
  them: Player;
  act: (action: Record<string, unknown>) => void;
}

export function byPid(state: RoomState, pid: string | null | undefined): Player {
  return state.players.find((p) => p.pid === pid) || { pid: pid || '?', name: 'لاعب', avatar: 'Felix', connected: false, ready: false, score: 0, isHost: false };
}

export function Dots({ total, current }: { total: number; current: number }) {
  return (
    <div className="flex items-center justify-center gap-1.5">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={cn(
            'h-1.5 rounded-full transition-all duration-300',
            i === current ? 'w-7 bg-[#d69a3a]' : i < current ? 'w-1.5 bg-[#d69a3a]/45' : 'w-1.5 bg-black/[0.1]',
          )}
        />
      ))}
    </div>
  );
}

export function MiniAvatar({ avatar, className }: { avatar: string; className?: string }) {
  const isImg = !isEmojiAvatar(avatar);
  return (
    <span className={cn('inline-flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#f3efe8]', className)}>
      {isImg ? <img src={avatarUrl(avatar)} alt="" className="h-full w-full object-cover" /> : <span className="text-xs leading-none">{avatar}</span>}
    </span>
  );
}

export function PickerChips({ players, targetPid, label }: { players: Player[]; targetPid: string; label?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {label && <span className="text-[0.68rem] font-semibold text-stone-500">{label}</span>}
      {players.map((p) => {
        const active = p.pid === targetPid;
        return (
          <span
            key={p.pid}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all',
              active ? 'border-[#d69a3a]/35 bg-amber-50 text-stone-800' : 'border-black/[0.08] bg-white/70 text-stone-400',
            )}
          >
            <MiniAvatar avatar={p.avatar} />
            {p.name}
          </span>
        );
      })}
    </div>
  );
}

export function PickerChip({ player, active, label }: { player: Player; active?: boolean; label?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all',
        active ? 'border-[#d69a3a]/35 bg-amber-50 text-stone-800' : 'border-black/[0.08] bg-white/70 text-stone-400',
      )}
    >
      {label && <span className="text-stone-500">{label}</span>}
      <MiniAvatar avatar={player.avatar} />
      {player.name}
    </span>
  );
}

export function PromptCard({ children, label = 'المطلوب', className }: { children: ReactNode; label?: string; className?: string }) {
  return (
    <div className={cn('relative overflow-hidden rounded-3xl border border-black/[0.08] bg-[#fcfaf6] p-5 text-center shadow-[0_6px_20px_rgba(0,0,0,0.04)]', className)}>
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-1"
        style={{ background: 'linear-gradient(90deg, var(--accent-1, #d69a3a), var(--accent-2, #7aa7e8))' }}
      />
      <p className="text-[0.66rem] font-bold uppercase tracking-[0.18em] text-stone-400">{label}</p>
      <p className="mt-3 font-display text-[1.35rem] font-extrabold leading-snug text-balance text-stone-800">{children}</p>
    </div>
  );
}

export function EntryCard({
  player,
  text,
  label,
  mine,
  className,
  delay = 0,
}: {
  player: Player;
  text: string;
  label?: string;
  mine?: boolean;
  className?: string;
  delay?: number;
}) {
  return (
    <div className={cn('animate-rise rounded-2xl border border-black/[0.08] bg-white/85 p-3.5', className)} style={{ animationDelay: `${delay}ms` }}>
      <div className="mb-2 flex items-center gap-2">
        <Avatar emoji={player.avatar} size="xs" />
        <span className="min-w-0 truncate text-sm font-semibold text-stone-800">{player.name}</span>
        {label && <span className="text-[0.62rem] font-bold uppercase tracking-wide text-stone-400">{label}</span>}
        {mine && <span className="ms-auto text-[0.62rem] font-bold text-stone-400">أنت</span>}
      </div>
      <p className="whitespace-pre-wrap break-words text-[0.96rem] leading-relaxed text-stone-700">{text || '...'}</p>
    </div>
  );
}

export function KindChip({ kind }: { kind: 'truth' | 'challenge' }) {
  const truth = kind === 'truth';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold',
        truth ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
      )}
    >
      <span>{truth ? '💬' : '⚡'}</span>
      {truth ? 'حقيقة' : 'تحدٍ'}
    </span>
  );
}
