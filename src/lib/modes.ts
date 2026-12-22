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
  storyGoneWrong: {
    id: 'storyGoneWrong',
    name: 'قصة خرجت عن السيطرة',
    emoji: '📖',
    tagline: 'تحفة أدبية كتبها شخصان غير مسؤولين.',
    description: 'اكتبا قصة معاً سطراً بسطر، مع كلمات إلزامية ومنعطفات مفاجئة.',
    accent: ['#e7aa7a', '#f0c36a'],
    glow: 'rgba(231, 170, 122, 0.24)',
  },
  chaosWheel: {
    id: 'chaosWheel',
    name: 'عجلة الفوضى',
    emoji: '🎡',
    tagline: 'أدر العجلة. تقبّل مصيرك.',
    description: 'العجلة تختار التحدي، وأنت تنفّذه، وصديقك يقيّم النتيجة.',
    accent: ['#f0c36a', '#de9a86'],
    glow: 'rgba(240, 195, 106, 0.24)',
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
  'storyGoneWrong',
  'chaosWheel',
  'thisOrThat',
] as const;

export const AVATARS = [
  'Felix', 'Luna', 'Omar', 'Mimi', 'Zaki', 'Nora', 'Rami', 'Hana',
  'Sami', 'Layla', 'Yara', 'Fadi', 'Jude', 'Kareem', 'Dana', 'Reem',
];

export function avatarUrl(seed: string): string {
  return `https://api.dicebear.com/9.x/adventurer/svg?seed=${encodeURIComponent(seed)}&backgroundColor=f6e7c8,dff1ea,e8ecfb,f7e2df,f2ead7,e7f2e8,f0e8f8,eaf1fb`;
}

export function isEmojiAvatar(value: string): boolean {
  return !/^[A-Za-z0-9_-]+$/.test(value);
}

export const REACTIONS = ['😂', '😭', '🤯', '❤️', '🙄', '🔥'];

export function accentOf(modeId: string): [string, string] {
  return MODE_META[modeId]?.accent ?? ['#d7b36a', '#8fd3b6'];
}
