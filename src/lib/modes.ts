export interface ModeMeta {
  id: string;
  name: string;
  emoji: string;
  tagline: string;
  description: string;
  accent: [string, string];
  glow: string;
}

export const MODE_META: Record<string, ModeMeta> = {
  makeMeLaugh: {
    id: 'makeMeLaugh',
    name: 'أضحكني',
    emoji: '🤣',
    tagline: 'قدّم عرضك. وافضح نفسك بأناقة.',
    description: 'كلاكما يحصل على مهمة أداء مضحكة. قدّموا عروضكم، ثم صوّتوا بسرّية للأطرف.',
    accent: ['#e7a96f', '#d9787a'],
    glow: 'rgba(231, 169, 111, 0.26)',
  },
  whoKnowsWho: {
    id: 'whoKnowsWho',
    name: 'من يعرف الآخر؟',
    emoji: '🔮',
    tagline: 'هل تعرف صديقك فعلاً؟',
    description: 'أجب عن نفسك بصدق، ودَع صديقك يتوقّع إجابتك. ثم تنكشف الحقيقة.',
    accent: ['#93a8f0', '#7fd0c4'],
    glow: 'rgba(147, 168, 240, 0.24)',
  },
  crazySituations: {
    id: 'crazySituations',
    name: 'مواقف مجنونة',
    emoji: '🌀',
    tagline: 'ماذا ستفعل لو...؟',
    description: 'سيناريوهات عبثية وردود سريعة. اختارا بسرّية واكتشفا هل تفكيران بالطريقة نفسها.',
    accent: ['#86cfa8', '#76b9d8'],
    glow: 'rgba(134, 207, 168, 0.22)',
  },
  truthOrChallenge: {
    id: 'truthOrChallenge',
    name: 'حقيقة أم تحدٍ',
    emoji: '🎭',
    tagline: 'اختر جرأتك.',
    description: 'حقيقة أو تحدٍ — مع حقّ التخطي دائماً. صديقك هو الحكم.',
    accent: ['#e39a8c', '#f0c36a'],
    glow: 'rgba(227, 154, 140, 0.24)',
  },
  guessMyMind: {
    id: 'guessMyMind',
    name: 'خمن ما في بالي',
    emoji: '🧠',
    tagline: 'اختيار سري... وكشف في اللحظة نفسها.',
    description: 'أحدكما يختار سراً، والآخر يحاول قراءة أفكاره. ثم تنقلب الأدوار.',
    accent: ['#9aa8f5', '#87c6e6'],
    glow: 'rgba(154, 168, 245, 0.24)',
  },
  thisOrThat: {
    id: 'thisOrThat',
    name: 'هذا أو ذاك',
    emoji: '⚡',
    tagline: 'اختيارات سريعة. آراء صادمة.',
    description: 'سلسلة خيارات سريعة بين شيئين. هل أنتما نسخة واحدة أم ضدّان؟',
    accent: ['#8fd3b6', '#93b7ea'],
    glow: 'rgba(143, 211, 182, 0.24)',
  },
};

export const MODE_ORDER = [
  'makeMeLaugh',
  'whoKnowsWho',
  'crazySituations',
  'truthOrChallenge',
  'guessMyMind',
  'thisOrThat',
] as const;

export const AVATARS = [
  'Felix', 'Luna', 'Omar', 'Mimi', 'Zaki', 'Nora', 'Rami', 'Hana',
  'Sami', 'Layla', 'Yara', 'Fadi', 'Jude', 'Kareem', 'Dana', 'Reem',
];

export function avatarUrl(seed: string): string {
  return `/avatars/${encodeURIComponent(seed)}.webp`;
}

export function isEmojiAvatar(value: string): boolean {
  return !/^[A-Za-z0-9_-]+$/.test(value);
}

export type ReactionKind = 'laugh' | 'cry' | 'wow' | 'love' | 'confused' | 'fire';
export const REACTIONS: { id: string; kind: ReactionKind; label: string }[] = [
  { id: '😂', kind: 'laugh', label: 'ضحك' },
  { id: '😭', kind: 'cry', label: 'بكاء' },
  { id: '🤯', kind: 'wow', label: 'مذهول' },
  { id: '❤️', kind: 'love', label: 'حب' },
  { id: '🙄', kind: 'confused', label: 'مستغرب' },
  { id: '🔥', kind: 'fire', label: 'نار' },
];

export function accentOf(modeId: string): [string, string] {
  return MODE_META[modeId]?.accent ?? ['#d7b36a', '#8fd3b6'];
}
