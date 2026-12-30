export type NavItem = {
  href: string;
  label: string;
  shortLabel: string;
  description: string;
};

export const PRIMARY_NAV: NavItem[] = [
  { href: '/', label: 'Home', shortLabel: 'Home', description: 'Sanctuary overview & daily reflection' },
  { href: '/listen', label: 'In His Presence', shortLabel: 'Listen', description: 'Live radio stream & schedule' },
  { href: '/bible', label: 'The Bible', shortLabel: 'Bible', description: 'Complete 66-book Protestant canon' },
  { href: '/community', label: 'Community', shortLabel: 'Community', description: 'Groups, discussions & prayer' },
  { href: '/phos', label: 'PHOS', shortLabel: 'PHOS', description: 'AI Scripture companion' },
];

export type ProgrammeSlot = {
  id: string;
  time: string;
  title: string;
  host: string;
  category: string;
  summary: string;
  startHour: number;
  endHour: number;
};

export const DAILY_RHYTHM: ProgrammeSlot[] = [
  {
    id: 'dawn-watch',
    time: '05:00 — 08:00 GMT',
    title: 'Dawn Watch & Morning Prayer',
    host: 'Ministry Prayer Team',
    category: 'Prayer',
    summary: 'Quiet Scripture reading, morning intercession, and reflective instrumental worship.',
    startHour: 5,
    endHour: 8,
  },
  {
    id: 'morning-praise',
    time: '08:00 — 12:00 GMT',
    title: 'Morning Praise & Sound Teaching',
    host: 'The Bride Studio',
    category: 'Worship & Word',
    summary: 'Uplifting congregational worship paired with concise doctrinal encouragement.',
    startHour: 8,
    endHour: 12,
  },
  {
    id: 'midday-stillness',
    time: '12:00 — 16:00 GMT',
    title: 'Midday Stillness',
    host: 'In His Presence Stream',
    category: 'Contemplative',
    summary: 'Uninterrupted worship and readings from the Psalms to anchor the afternoon.',
    startHour: 12,
    endHour: 16,
  },
  {
    id: 'evening-devotion',
    time: '16:00 — 21:00 GMT',
    title: 'Evening Devotion & Fellowship',
    host: 'Community Hosts',
    category: 'Ministry',
    summary: 'Sermon excerpts, testimonies from listeners, and evening praise.',
    startHour: 16,
    endHour: 21,
  },
  {
    id: 'night-sanctuary',
    time: '21:00 — 05:00 GMT',
    title: 'Night Sanctuary',
    host: 'In His Presence Stream',
    category: 'Overnight',
    summary: 'Peaceful overnight worship and Scripture meditation through the quiet hours.',
    startHour: 21,
    endHour: 29,
  },
];

export type ListeningMood = {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  scriptureRef: string;
};

export const LISTENING_MOODS: ListeningMood[] = [
  {
    id: 'quiet-worship',
    index: '01',
    title: 'Quiet worship',
    subtitle: 'Slow down and stay attentive in His presence.',
    scriptureRef: 'Psalm 46:10',
  },
  {
    id: 'morning-word',
    index: '02',
    title: 'Word & devotion',
    subtitle: 'Steady teaching and Scripture for the day ahead.',
    scriptureRef: 'Psalm 119:105',
  },
  {
    id: 'prayer-stillness',
    index: '03',
    title: 'Prayer & intercession',
    subtitle: 'Bring burdens, gratitude, and quiet requests before God.',
    scriptureRef: 'Philippians 4:6–7',
  },
  {
    id: 'praise-thanks',
    index: '04',
    title: 'Praise & gratitude',
    subtitle: 'Songs of thanksgiving for the whole household of faith.',
    scriptureRef: 'Psalm 100:4',
  },
];

export type DailyVerse = {
  text: string;
  reference: string;
  edition: string;
};

export const DAILY_VERSES: DailyVerse[] = [
  {
    text: 'The Lord is my strength and my shield; my heart has trusted in him, and I am helped.',
    reference: 'Psalm 28:7',
    edition: 'WEB',
  },
  {
    text: 'Your word is a lamp to my feet, and a light for my path.',
    reference: 'Psalm 119:105',
    edition: 'WEB',
  },
  {
    text: 'Be still, and know that I am God. I will be exalted among the nations.',
    reference: 'Psalm 46:10',
    edition: 'WEB',
  },
  {
    text: 'Let the word of Christ dwell in you richly; in all wisdom teaching and admonishing one another.',
    reference: 'Colossians 3:16',
    edition: 'WEB',
  },
  {
    text: 'Come to me, all you who labor and are heavily burdened, and I will give you rest.',
    reference: 'Matthew 11:28',
    edition: 'WEB',
  },
  {
    text: 'For where two or three are gathered together in my name, there I am in the middle of them.',
    reference: 'Matthew 18:20',
    edition: 'WEB',
  },
  {
    text: 'The light shines in the darkness, and the darkness has not overcome it.',
    reference: 'John 1:5',
    edition: 'WEB',
  },
];

export const DEFAULT_COMMUNITY_GROUPS = [
  {
    id: 'scripture-study',
    slug: 'scripture-study',
    name: 'Scripture Study',
    description: 'Thoughtful chapter-by-chapter reading notes, questions, and insights across the Old and New Testaments.',
    cadence: 'Weekly reading rhythm',
  },
  {
    id: 'prayer-circle',
    slug: 'prayer-circle',
    name: 'Intercession & Prayer',
    description: 'A respectful space to share encouragement and lift up needs together under prayer-team care.',
    cadence: 'Daily prayer watch',
  },
  {
    id: 'worship-notes',
    slug: 'worship-notes',
    name: 'Worship & Ministry',
    description: 'Reflections on hymns, psalms, sermons, and broadcasts heard on In His Presence.',
    cadence: 'Ongoing fellowship',
  },
  {
    id: 'new-believers',
    slug: 'new-believers',
    name: 'Foundations of Faith',
    description: 'Warm, welcoming conversation for anyone exploring Christian faith or growing in early discipleship.',
    cadence: 'Guided discussions',
  },
];

export const PHOS_STARTER_PROMPTS = [
  'Help me understand Psalm 46 in its historical context.',
  'Suggest a 7-day reading plan through the Gospel of John.',
  'What does Scripture teach about peace during anxiety?',
  'Explain the difference between the Old and New Covenants clearly.',
];

export function getDailyVerse(date = new Date()): DailyVerse {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / 86_400_000);
  return DAILY_VERSES[dayOfYear % DAILY_VERSES.length];
}

export function getCurrentProgramme(date = new Date()): ProgrammeSlot {
  const gmtHour = date.getUTCHours();
  const adjusted = gmtHour < 5 ? gmtHour + 24 : gmtHour;
  return (
    DAILY_RHYTHM.find(slot => adjusted >= slot.startHour && adjusted < slot.endHour) ||
    DAILY_RHYTHM[0]
  );
}
