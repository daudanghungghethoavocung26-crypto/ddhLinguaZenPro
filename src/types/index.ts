export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export type LanguageCode = 'en' | 'ja' | 'zh' | 'ko' | 'de' | 'es';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  flag: string;
  voiceLang: string;
}

export type SRSGrade = 1 | 2 | 3 | 4; // 1: Again, 2: Hard, 3: Good, 4: Easy

export interface Flashcard {
  id: string;
  deckId: string;
  language: LanguageCode;
  targetWord: string;
  phonetic: string; // IPA or Furigana/Pinyin
  partOfSpeech: string;
  meaningVi: string;
  nuanceNote: string; // Deep contextual nuance
  collocation: string;
  exampleSentence: string;
  exampleTranslation: string;
  clozeSentence?: string; // "I need to _____ this issue immediately."
  clozeAnswer?: string;
  level: CEFRLevel;
  isMandatory?: boolean; // Thuộc bộ từ BẮT BUỘC phải học
  tags?: string[];
  // SM-2 SRS state
  srs: {
    repetition: number;
    intervalDays: number;
    easeFactor: number;
    dueDate: string; // YYYY-MM-DD
    lastReviewed?: string;
    lapses: number;
    state: 'new' | 'learning' | 'review' | 'mastered';
  };
}

export interface Deck {
  id: string;
  title: string;
  description: string;
  language: LanguageCode;
  level: CEFRLevel;
  iconName: string;
  isMandatory?: boolean; // Bộ từ bắt buộc phải học theo giáo trình
  targetDueDate?: string;
  cardCount?: number;
  parentFolder?: string; // Cấu trúc thư mục cha (hỗ trợ phân cấp cây thư mục)
  color?: string; // Mã màu sắc nhận diện bộ thẻ
}

export interface UserDeckSyncRecord {
  deckId: string;
  deckName: string;
  parentFolder?: string;
  color?: string;
  cardIds?: string[];
  language?: LanguageCode;
  level?: CEFRLevel;
  iconName?: string;
  description?: string;
  isMandatory?: boolean;
  targetDueDate?: string;
  cardCount?: number;
  updatedAt?: string;
}

export interface DialogueTurn {
  id: string;
  speaker: string;
  role: 'partner' | 'learner';
  avatar: string;
  text: string;
  phonetic?: string;
  translationVi: string;
  culturalNote?: string;
  options?: Array<{
    id: string;
    text: string;
    isOptimal: boolean;
    feedback: string;
    nextTurnId?: string;
  }>;
}

export interface Scenario {
  id: string;
  title: string;
  description: string;
  language: LanguageCode;
  level: CEFRLevel;
  category: 'travel' | 'business' | 'daily' | 'healthcare' | 'dining' | 'social';
  situationContext: string;
  dialogue: DialogueTurn[];
  keyExpressions: Array<{
    phrase: string;
    phonetic: string;
    meaningVi: string;
    realLifeUsage: string;
  }>;
}

export interface MockTestQuestion {
  id: string;
  type: 'grammar' | 'vocabulary' | 'contextual_reading' | 'listening_dialogue' | 'pragmatics';
  prompt: string;
  contextPassage?: string;
  audioScript?: string;
  options: string[];
  correctAnswerIndex: number;
  explanationVi: string;
  skill: 'grammar' | 'vocabulary' | 'listening' | 'pragmatics' | 'reading';
}

export interface MockTest {
  id: string;
  title: string;
  subtitle: string;
  language: LanguageCode;
  targetLevel: CEFRLevel;
  timeLimitMinutes: number;
  questions: MockTestQuestion[];
}

export interface UserSkillRadar {
  grammar: number; // 0 - 100
  vocabulary: number;
  listening: number;
  reflex: number;
  realUse: number;
}

export type LeagueTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'master' | 'legend';

export interface LeaderboardCompetitor {
  id: string;
  name: string;
  avatar: string;
  xp: number;
  streak: number;
  isUser?: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  role: 'admin' | 'learner';
  isAdmin: boolean;
  targetLanguage: LanguageCode;
  currentLevel: CEFRLevel;
  dailyGoalMinutes: number;
  dailyCardsTarget: number;
  streak: number;
  lastActiveDate: string; // YYYY-MM-DD
  totalMinutesStudied: number;
  totalCardsReviewed: number;
  masteredCardsCount: number;
  xp: number;
  gemBalance: number;
  streakFreezeEquipped: number;
  leagueTier: LeagueTier;
  todayReviewedCount: number;
  customAppUrl?: string;
  skillRadar: UserSkillRadar;
  reminderTime: string; // HH:mm
  reminderEnabled: boolean;
  soundEnabled: boolean;
  zenModeDefault: boolean;
  user_decks?: UserDeckSyncRecord[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'tutor';
  text: string;
  timestamp: string;
  grammarFeedback?: {
    original: string;
    improved: string;
    reason: string;
  };
  suggestedPhrases?: string[];
}

export interface SquadMember {
  id: string;
  name: string;
  avatar: string;
  weeklyXp: number;
  targetXp: number;
  streak: number;
  isUser?: boolean;
  statusText?: string;
  lastNudgeTime?: string;
}

export interface StudySquad {
  id: string;
  name: string;
  inviteCode: string;
  targetWeeklyXp: number; // e.g. 1500 XP total
  currentWeeklyXp: number;
  members: SquadMember[];
  chestStatus: 'locked' | 'unlocked' | 'claimed';
  chestRewards: {
    gems: number;
    badgeName: string;
    voucherCode: string;
    pdfMaterialTitle: string;
  };
}

export interface StudyRoomPeer {
  id: string;
  name: string;
  avatar: string;
  avatarType: 'lofi_boy' | 'lofi_girl' | 'cat_zen' | 'cyber_owl';
  task: string;
  focusMinutes: number;
  isMuted: boolean;
  isCamOn: boolean;
  kudosReceived: number;
  isUser?: boolean;
}

export type AppTab = 'srs' | 'vault' | 'scenarios' | 'tutor' | 'tests' | 'progress' | 'leaderboard' | 'community' | 'admin';
