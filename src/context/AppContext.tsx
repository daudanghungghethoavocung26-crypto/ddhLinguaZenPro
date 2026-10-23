import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppTab,
  CEFRLevel,
  Deck,
  Flashcard,
  LanguageCode,
  MockTest,
  Scenario,
  SRSGrade,
  UserProfile,
  UserSkillRadar,
} from '../types/index.ts';
import {
  INITIAL_DECKS,
  INITIAL_FLASHCARDS,
  INITIAL_MOCK_TESTS,
  INITIAL_SCENARIOS,
  INITIAL_USER_PROFILE,
  SUPPORTED_LANGUAGES,
} from '../data/initialData.ts';
import { calculateSM2, getTodayDateString, isCardDue } from '../utils/srsEngine.ts';
import { playChime, sendDailyReminderNotification } from '../utils/notifications.ts';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  testConnection,
  signInWithGoogle,
  logOut,
  saveUserProfileToCloud,
  fetchUserProfileFromCloud,
  syncCardsToCloud,
  fetchCardsFromCloud,
  updatePublicProfile,
} from '../services/firebase.ts';

export const SHARED_APP_URL = 'https://ais-pre-kqd3jdkn5ji2rf7fk5vxpz-37339387743.asia-northeast1.run.app';

interface AppContextType {
  userProfile: UserProfile;
  decks: Deck[];
  flashcards: Flashcard[];
  scenarios: Scenario[];
  mockTests: MockTest[];
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  selectedLanguage: LanguageCode;
  setSelectedLanguage: (lang: LanguageCode) => void;
  zenMode: boolean;
  setZenMode: (val: boolean) => void;

  // Filtered collections
  dueCards: Flashcard[];
  masteredCards: Flashcard[];
  mandatoryCards: Flashcard[];
  learningCards: Flashcard[];

  // SRS & Card actions
  gradeCard: (cardId: string, grade: SRSGrade) => void;
  addCustomCard: (card: Omit<Flashcard, 'id' | 'srs'>) => void;
  updateCard: (cardId: string, partial: Partial<Flashcard>) => void;
  deleteCard: (cardId: string) => void;
  markCardMastered: (cardId: string, mastered: boolean) => void;
  toggleCardMandatory: (cardId: string) => void;
  batchImportCards: (deckId: string, cards: Array<Omit<Flashcard, 'id' | 'srs'>>) => void;
  smartUpsertBatchCards: (
    newItems: Array<Partial<Flashcard> & { targetWord: string; language?: LanguageCode; topic?: string }>,
    options?: { autoCreateDeck?: boolean; targetDeckId?: string; defaultLevel?: CEFRLevel; defaultLanguage?: LanguageCode }
  ) => { createdCount: number; updatedCount: number; totalProcessed: number; deckId: string };
  exportAnkiCSV: (cardsToExport?: Flashcard[], deckName?: string) => void;
  resetDeckProgress: (deckId: string) => void;

  // Gamification & Shop
  buyStreakFreeze: () => boolean;
  leaderboardUsers: Array<{
    id: string;
    rank: number;
    name: string;
    avatar: string;
    xp: number;
    streak: number;
    isUser?: boolean;
    trend: 'up' | 'down' | 'same';
  }>;

  // Deck Management (Admin)
  createDeck: (deckData: Omit<Deck, 'id'>) => Deck;
  updateDeck: (deckId: string, partial: Partial<Deck>) => void;
  deleteDeck: (deckId: string) => void;

  // Admin & User profile
  isAdmin: boolean;
  toggleAdminRole: () => void;
  updateUserProfile: (partial: Partial<UserProfile>) => void;
  recordStudyMinutes: (minutes: number) => void;
  updateSkillRadar: (gains: Partial<UserSkillRadar>) => void;

  // Backup, Sync & Share Link
  exportDataJson: () => void;
  importDataJson: (jsonStr: string) => boolean;
  resetAllToDefault: () => void;
  getShareableLink: (paramString?: string) => string;

  // Firebase Auth & Cloud Firestore Sync
  firebaseUser: User | null;
  isCloudSyncing: boolean;
  lastCloudSync: string | null;
  cloudSyncError: string | null;
  loginWithGoogle: () => Promise<void>;
  logoutGoogle: () => Promise<void>;
  pushLocalToCloud: () => Promise<boolean>;
  pullFromCloudStorage: () => Promise<boolean>;
  syncMyPublicProfile: () => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

const STORAGE_KEYS = {
  PROFILE: 'linguazen_profile_v3',
  DECKS: 'linguazen_decks_v3',
  CARDS: 'linguazen_cards_v3',
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [userProfile, setUserProfileState] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PROFILE);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to load profile:', e);
    }
    return INITIAL_USER_PROFILE;
  });

  const [decks, setDecks] = useState<Deck[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DECKS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to load decks:', e);
    }
    return INITIAL_DECKS;
  });

  const [flashcards, setFlashcards] = useState<Flashcard[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CARDS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Failed to load cards:', e);
    }
    return INITIAL_FLASHCARDS;
  });

  const [scenarios] = useState<Scenario[]>(INITIAL_SCENARIOS);
  const [mockTests] = useState<MockTest[]>(INITIAL_MOCK_TESTS);

  const [activeTab, setActiveTab] = useState<AppTab>('srs');
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageCode>(userProfile.targetLanguage || 'en');
  const [zenMode, setZenMode] = useState<boolean>(userProfile.zenModeDefault || false);

  // Firebase Auth & Cloud Sync States
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isCloudSyncing, setIsCloudSyncing] = useState<boolean>(false);
  const [lastCloudSync, setLastCloudSync] = useState<string | null>(null);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);

  // Test connection & monitor Firebase Auth State
  useEffect(() => {
    testConnection();
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setFirebaseUser(u);
      if (u) {
        setIsCloudSyncing(true);
        try {
          const cloudProfile = await fetchUserProfileFromCloud(u.uid);
          if (cloudProfile) {
            setUserProfileState((prev) => {
              const merged: UserProfile = {
                ...prev,
                ...cloudProfile,
                name: u.displayName || cloudProfile.name || prev.name,
                email: u.email || cloudProfile.email || prev.email,
                streak: Math.max(prev.streak, cloudProfile.streak || 0),
                xp: Math.max(prev.xp, cloudProfile.xp || 0),
              };
              saveUserProfileToCloud(u.uid, merged, decks, flashcards).catch(console.error);
              return merged;
            });

            // Phục hồi cấu trúc cây thư mục và bộ thẻ decks { deckId, deckName, parentFolder, color, cardIds }
            if (cloudProfile.user_decks && Array.isArray(cloudProfile.user_decks) && cloudProfile.user_decks.length > 0) {
              const reconstructedDecks: Deck[] = cloudProfile.user_decks.map((ud) => ({
                id: ud.deckId,
                title: ud.deckName,
                parentFolder: ud.parentFolder || 'root',
                color: ud.color || '#8057F5',
                language: ud.language || 'en',
                level: ud.level || 'B1',
                iconName: ud.iconName || 'BookOpen',
                description: ud.description || '',
                isMandatory: Boolean(ud.isMandatory),
                targetDueDate: ud.targetDueDate || '',
                cardCount: Array.isArray(ud.cardIds) ? ud.cardIds.length : (ud.cardCount || 0),
              }));
              setDecks((localDecks) => {
                const deckMap = new Map<string, Deck>();
                localDecks.forEach((d) => deckMap.set(d.id, d));
                reconstructedDecks.forEach((d) => deckMap.set(d.id, d));
                return Array.from(deckMap.values());
              });
            }

            const cloudCards = await fetchCardsFromCloud(u.uid);
            if (cloudCards && cloudCards.length > 0) {
              setFlashcards((localCards) => {
                const cardMap = new Map<string, Flashcard>();
                localCards.forEach((c) => cardMap.set(c.id, c));
                cloudCards.forEach((c) => cardMap.set(c.id, c));
                const mergedCards = Array.from(cardMap.values());
                syncCardsToCloud(u.uid, mergedCards).catch(console.error);
                return mergedCards;
              });
            } else {
              syncCardsToCloud(u.uid, flashcards).catch(console.error);
            }
          } else {
            await saveUserProfileToCloud(
              u.uid,
              {
                ...userProfile,
                name: u.displayName || userProfile.name,
                email: u.email || userProfile.email,
              },
              decks,
              flashcards
            );
            await syncCardsToCloud(u.uid, flashcards);
            await updatePublicProfile(u.uid, userProfile.xp, userProfile.streak, {
              displayName: u.displayName || userProfile.name,
              photoURL: u.photoURL || '',
            }).catch(console.error);
          }
          const timeStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
          setLastCloudSync(timeStr);
        } catch (e: any) {
          console.error('Error during initial cloud auth sync:', e);
          setCloudSyncError(e?.message || 'Lỗi kết nối Cloud');
        } finally {
          setIsCloudSyncing(false);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Sync state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(userProfile));
    } catch (e) {
      console.error('Storage quota or error:', e);
    }
  }, [userProfile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DECKS, JSON.stringify(decks));
    } catch (e) {
      console.error('Storage quota or error:', e);
    }
  }, [decks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(flashcards));
    } catch (e) {
      console.error('Storage quota or error:', e);
    }
  }, [flashcards]);

  // Streak verification on load
  useEffect(() => {
    const today = getTodayDateString();
    const last = userProfile.lastActiveDate;
    if (last !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yStr = yesterday.toISOString().split('T')[0];
      if (last < yStr) {
        setUserProfileState((prev) => ({
          ...prev,
          streak: 1,
          lastActiveDate: today,
        }));
      }
    }
  }, []);

  // Filtered card lists
  const currentLangCards = useMemo(() => {
    return flashcards.filter((c) => c.language === selectedLanguage);
  }, [flashcards, selectedLanguage]);

  const dueCards = useMemo(() => {
    const today = getTodayDateString();
    return currentLangCards.filter((c) => isCardDue(c, today));
  }, [currentLangCards]);

  const masteredCards = useMemo(() => {
    return currentLangCards.filter((c) => c.srs.state === 'mastered' || c.srs.intervalDays >= 14);
  }, [currentLangCards]);

  const mandatoryCards = useMemo(() => {
    return currentLangCards.filter((c) => {
      const parentDeck = decks.find((d) => d.id === c.deckId);
      return Boolean(c.isMandatory || parentDeck?.isMandatory);
    });
  }, [currentLangCards, decks]);

  const learningCards = useMemo(() => {
    return currentLangCards.filter((c) => c.srs.state !== 'mastered' && c.srs.intervalDays < 14);
  }, [currentLangCards]);

  const isAdmin = Boolean(
    userProfile.isAdmin ||
    userProfile.role === 'admin' ||
    userProfile.email?.toLowerCase() === 'daudanghung27@gmail.com'
  );

  const toggleAdminRole = () => {
    setUserProfileState((prev) => {
      const nextAdminState = !prev.isAdmin;
      return {
        ...prev,
        isAdmin: nextAdminState,
        role: nextAdminState ? 'admin' : 'learner',
      };
    });
    if (userProfile.soundEnabled) playChime('click');
  };

  const updateUserProfile = (partial: Partial<UserProfile>) => {
    setUserProfileState((prev) => ({ ...prev, ...partial }));
  };

  const recordStudyMinutes = (minutes: number) => {
    setUserProfileState((prev) => {
      const today = getTodayDateString();
      const newStreak = prev.lastActiveDate === today ? prev.streak : prev.streak + 1;
      return {
        ...prev,
        streak: newStreak,
        lastActiveDate: today,
        totalMinutesStudied: prev.totalMinutesStudied + minutes,
      };
    });
  };

  const updateSkillRadar = (gains: Partial<UserSkillRadar>) => {
    setUserProfileState((prev) => {
      const current = { ...prev.skillRadar };
      for (const key of Object.keys(gains) as Array<keyof UserSkillRadar>) {
        if (gains[key] !== undefined) {
          current[key] = Math.min(100, Math.max(10, current[key] + (gains[key] || 0)));
        }
      }
      return { ...prev, skillRadar: current };
    });
  };

  // Grade Card via SM-2
  const gradeCard = (cardId: string, grade: SRSGrade) => {
    const today = getTodayDateString();
    setFlashcards((prev) =>
      prev.map((c) => {
        if (c.id !== cardId) return c;
        const newSRS = calculateSM2(c.srs, grade, today);
        return { ...c, srs: newSRS };
      })
    );

    const xpGain = grade === 4 ? 20 : grade === 3 ? 15 : grade === 2 ? 10 : 5;

    setUserProfileState((prev) => {
      const isNewActiveDay = prev.lastActiveDate !== today;
      const isMasteredNow = grade >= 3;
      const nextTodayCount = (isNewActiveDay ? 0 : (prev.todayReviewedCount || 0)) + 1;
      const nextXP = (prev.xp || 0) + xpGain;
      const nextStreak = isNewActiveDay ? prev.streak + 1 : prev.streak;

      // Tự động cập nhật đồng thời lên bộ sưu tập public_profiles trên Firestore
      if (firebaseUser?.uid) {
        updatePublicProfile(firebaseUser.uid, nextXP, nextStreak, {
          displayName: firebaseUser.displayName || prev.name,
          photoURL: firebaseUser.photoURL || '',
        }).catch(console.error);
      }

      return {
        ...prev,
        lastActiveDate: today,
        streak: nextStreak,
        totalCardsReviewed: prev.totalCardsReviewed + 1,
        masteredCardsCount: isMasteredNow ? prev.masteredCardsCount + 1 : prev.masteredCardsCount,
        xp: nextXP,
        gemBalance: (prev.gemBalance || 0) + (grade >= 3 ? 3 : 1),
        todayReviewedCount: nextTodayCount,
      };
    });

    if (userProfile.soundEnabled) {
      playChime(grade >= 3 ? 'success' : 'flip');
    }
  };

  const buyStreakFreeze = (): boolean => {
    if ((userProfile.gemBalance || 0) < 50 || (userProfile.streakFreezeEquipped || 0) >= 2) {
      return false;
    }
    setUserProfileState((prev) => ({
      ...prev,
      gemBalance: prev.gemBalance - 50,
      streakFreezeEquipped: (prev.streakFreezeEquipped || 0) + 1,
    }));
    if (userProfile.soundEnabled) playChime('complete');
    return true;
  };

  // 30 Competitors for Weekly League (Top 10 promote, Bottom 5 demote)
  const leaderboardUsers = useMemo(() => {
    const rawCompetitors = [
      { id: 'c1', name: 'Nguyễn Minh Trí', avatar: '🦁', xp: 890, streak: 18, trend: 'up' as const },
      { id: 'c2', name: 'Trần Phương Linh', avatar: '🦊', xp: 760, streak: 14, trend: 'up' as const },
      { id: 'c3', name: 'Lê Hoàng Long', avatar: '🚀', xp: 680, streak: 21, trend: 'same' as const },
      { id: 'c4', name: 'Vũ Anh Thư', avatar: '🌸', xp: 620, streak: 9, trend: 'up' as const },
      { id: 'c5', name: 'Phạm Bảo Nam', avatar: '⚡', xp: 580, streak: 12, trend: 'down' as const },
      { id: 'c6', name: 'Đặng Thùy Chi', avatar: '🎨', xp: 530, streak: 7, trend: 'up' as const },
      { id: 'c7', name: 'Bùi Gia Huy', avatar: '🎧', xp: 490, streak: 5, trend: 'same' as const },
      // User is inserted here based on userProfile.xp
      { id: 'user', name: `${userProfile.name} (Bạn)`, avatar: '🌟', xp: userProfile.xp || 420, streak: userProfile.streak, isUser: true, trend: 'up' as const },
      { id: 'c8', name: 'Hoàng Mai Phương', avatar: '🐱', xp: 410, streak: 11, trend: 'down' as const },
      { id: 'c9', name: 'Đỗ Tuấn Kiệt', avatar: '🎮', xp: 390, streak: 6, trend: 'same' as const },
      { id: 'c10', name: 'Lý Khánh Vy', avatar: '📚', xp: 375, streak: 4, trend: 'up' as const },
      { id: 'c11', name: 'Hồ Quang Dũng', avatar: '🎸', xp: 340, streak: 8, trend: 'down' as const },
      { id: 'c12', name: 'Dương Hải Yến', avatar: '🐬', xp: 310, streak: 3, trend: 'same' as const },
      { id: 'c13', name: 'Phan Quốc Bảo', avatar: '⚽', xp: 290, streak: 2, trend: 'down' as const },
      { id: 'c14', name: 'Ngô Thu Trang', avatar: '🌻', xp: 270, streak: 5, trend: 'same' as const },
      { id: 'c15', name: 'Trịnh Tiến Đạt', avatar: '🏎️', xp: 250, streak: 4, trend: 'up' as const },
      { id: 'c16', name: 'Lâm Mỹ Duyên', avatar: '🦋', xp: 230, streak: 3, trend: 'same' as const },
      { id: 'c17', name: 'Đoàn Hữu Phước', avatar: '🛹', xp: 215, streak: 1, trend: 'down' as const },
      { id: 'c18', name: 'Tạ Minh Châu', avatar: '☕', xp: 195, streak: 6, trend: 'same' as const },
      { id: 'c19', name: 'Chu Đình Trọng', avatar: '🎯', xp: 180, streak: 2, trend: 'down' as const },
      { id: 'c20', name: 'Cao Ngọc Diệp', avatar: '🌿', xp: 165, streak: 3, trend: 'same' as const },
      { id: 'c21', name: 'Vương Thế Hùng', avatar: '🥊', xp: 150, streak: 1, trend: 'down' as const },
      { id: 'c22', name: 'Lưu Cẩm Tú', avatar: '🌙', xp: 135, streak: 2, trend: 'same' as const },
      { id: 'c23', name: 'Mai Nhật Minh', avatar: '⛵', xp: 120, streak: 1, trend: 'down' as const },
      { id: 'c24', name: 'Khổng Thanh Hà', avatar: '🍵', xp: 110, streak: 4, trend: 'same' as const },
      { id: 'c25', name: 'Bạch Đình Khang', avatar: '🎳', xp: 95, streak: 0, trend: 'down' as const },
      { id: 'c26', name: 'Thạch Hồng Nhung', avatar: '🌺', xp: 80, streak: 1, trend: 'down' as const },
      { id: 'c27', name: 'Tôn Thất An', avatar: '🎪', xp: 60, streak: 0, trend: 'down' as const },
      { id: 'c28', name: 'Diệp Ánh Nguyệt', avatar: '🎭', xp: 45, streak: 0, trend: 'down' as const },
      { id: 'c29', name: 'Kim Thành Phát', avatar: '⛺', xp: 25, streak: 0, trend: 'down' as const },
    ];

    // Sort descending by XP
    const sorted = [...rawCompetitors].sort((a, b) => b.xp - a.xp);
    return sorted.map((user, index) => ({
      ...user,
      rank: index + 1,
    }));
  }, [userProfile.xp, userProfile.name, userProfile.streak]);

  const addCustomCard = (cardData: Omit<Flashcard, 'id' | 'srs'>) => {
    const newCard: Flashcard = {
      ...cardData,
      id: `card-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      srs: {
        repetition: 0,
        intervalDays: 1,
        easeFactor: 2.5,
        dueDate: getTodayDateString(),
        lapses: 0,
        state: 'new',
      },
    };
    setFlashcards((prev) => [newCard, ...prev]);
    if (userProfile.soundEnabled) playChime('click');
  };

  const updateCard = (cardId: string, partial: Partial<Flashcard>) => {
    setFlashcards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, ...partial } : c))
    );
  };

  const deleteCard = (cardId: string) => {
    setFlashcards((prev) => prev.filter((c) => c.id !== cardId));
    if (userProfile.soundEnabled) playChime('click');
  };

  const markCardMastered = (cardId: string, mastered: boolean) => {
    const today = getTodayDateString();
    setFlashcards((prev) =>
      prev.map((c) => {
        if (c.id !== cardId) return c;
        return {
          ...c,
          srs: {
            ...c.srs,
            state: mastered ? 'mastered' : 'learning',
            intervalDays: mastered ? 30 : 1,
            repetition: mastered ? Math.max(3, c.srs.repetition + 1) : 0,
            lastReviewed: today,
          },
        };
      })
    );
    if (userProfile.soundEnabled) playChime(mastered ? 'success' : 'click');
  };

  const toggleCardMandatory = (cardId: string) => {
    setFlashcards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, isMandatory: !c.isMandatory } : c))
    );
    if (userProfile.soundEnabled) playChime('click');
  };

  const batchImportCards = (deckId: string, newCards: Array<Omit<Flashcard, 'id' | 'srs'>>) => {
    const today = getTodayDateString();
    const formatted: Flashcard[] = newCards.map((c, idx) => ({
      ...c,
      deckId,
      id: `imported-${Date.now()}-${idx}`,
      srs: {
        repetition: 0,
        intervalDays: 1,
        easeFactor: 2.5,
        dueDate: today,
        lapses: 0,
        state: 'new',
      },
    }));
    setFlashcards((prev) => [...formatted, ...prev]);
    if (userProfile.soundEnabled) playChime('success');
  };

  const smartUpsertBatchCards = (
    newItems: Array<Partial<Flashcard> & { targetWord: string; language?: LanguageCode; topic?: string }>,
    options?: { autoCreateDeck?: boolean; targetDeckId?: string; defaultLevel?: CEFRLevel; defaultLanguage?: LanguageCode }
  ) => {
    const today = getTodayDateString();
    const targetLang = options?.defaultLanguage || userProfile.targetLanguage || 'en';
    const defaultLvl: CEFRLevel = options?.defaultLevel || userProfile.currentLevel || 'B1';
    let assignedDeckId = options?.targetDeckId;

    if (!assignedDeckId) {
      const topicName = newItems[0]?.topic || (newItems[0]?.tags && newItems[0].tags[0]) || 'Chủ đề tổng hợp';
      const foundDeck = decks.find(
        (d) => d.language === targetLang && d.title.toLowerCase().includes(topicName.toLowerCase())
      );
      if (foundDeck) {
        assignedDeckId = foundDeck.id;
      } else {
        const newDeck = createDeck({
          title: `Chuyên đề: ${topicName}`,
          description: `Bộ từ vựng và ngữ pháp đa nguồn tự động chuẩn hóa cho ${targetLang.toUpperCase()}`,
          language: targetLang,
          level: defaultLvl,
          iconName: 'Sparkles',
        });
        assignedDeckId = newDeck.id;
      }
    }

    let createdCount = 0;
    let updatedCount = 0;

    setFlashcards((prev) => {
      const existingMap = new Map<string, Flashcard>();
      prev.forEach((c) => {
        const key = `${(c.language || 'en').toLowerCase()}:::${c.targetWord.trim().toLowerCase()}`;
        existingMap.set(key, c);
      });

      const updatedList = [...prev];

      newItems.forEach((item, idx) => {
        const itemWord = (item.targetWord || '').trim();
        if (!itemWord) return;
        const itemLang = item.language || targetLang;
        const wordKey = `${itemLang.toLowerCase()}:::${itemWord.toLowerCase()}`;

        if (existingMap.has(wordKey)) {
          // Bổ sung thông minh (Merge/Enrich without erasing SRS progress!)
          updatedCount++;
          const existingCard = existingMap.get(wordKey)!;
          const index = updatedList.findIndex((c) => c.id === existingCard.id);
          if (index !== -1) {
            updatedList[index] = {
              ...existingCard,
              meaningVi: item.meaningVi || existingCard.meaningVi,
              nuanceNote: item.nuanceNote || existingCard.nuanceNote,
              collocation: item.collocation || existingCard.collocation,
              exampleSentence: item.exampleSentence || existingCard.exampleSentence,
              exampleTranslation: item.exampleTranslation || existingCard.exampleTranslation,
              clozeSentence: item.clozeSentence || existingCard.clozeSentence,
              clozeAnswer: item.clozeAnswer || existingCard.clozeAnswer,
              partOfSpeech: item.partOfSpeech || existingCard.partOfSpeech,
              phonetic: item.phonetic || existingCard.phonetic,
              tags: Array.from(new Set([...(existingCard.tags || []), ...(item.tags || [])])),
            };
          }
        } else {
          // Từ chưa có: Tự động bổ sung từ mới vào đúng chủ đề và cấp độ!
          createdCount++;
          const newCard: Flashcard = {
            id: `card-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 5)}`,
            deckId: assignedDeckId!,
            language: itemLang,
            targetWord: itemWord,
            phonetic: item.phonetic || `/${itemWord.toLowerCase()}/`,
            partOfSpeech: item.partOfSpeech || 'noun',
            meaningVi: item.meaningVi || 'Đang cập nhật nghĩa',
            nuanceNote: item.nuanceNote || 'Từ vựng cốt lõi ngữ cảnh chuẩn.',
            collocation: item.collocation || '',
            exampleSentence: item.exampleSentence || `Understanding ${itemWord} is essential.`,
            exampleTranslation: item.exampleTranslation || `Hiểu từ ${itemWord} là rất quan trọng.`,
            clozeSentence: item.clozeSentence || `Understanding _____ is essential.`,
            clozeAnswer: item.clozeAnswer || itemWord,
            level: (item.level as CEFRLevel) || defaultLvl,
            tags: item.tags || [item.topic || 'Từ mới', defaultLvl],
            srs: {
              repetition: 0,
              intervalDays: 1,
              easeFactor: 2.5,
              dueDate: today,
              lapses: 0,
              state: 'new',
            },
          };
          updatedList.unshift(newCard);
          existingMap.set(wordKey, newCard);
        }
      });

      // Sync to cloud if user is logged in
      if (firebaseUser?.uid) {
        syncCardsToCloud(firebaseUser.uid, updatedList).catch(console.error);
      }

      return updatedList;
    });

    if (userProfile.soundEnabled) playChime('success');
    return {
      createdCount,
      updatedCount,
      totalProcessed: newItems.length,
      deckId: assignedDeckId!,
    };
  };

  const exportAnkiCSV = (cardsToExport?: Flashcard[], deckName?: string) => {
    const list = cardsToExport || flashcards;
    if (list.length === 0) return;

    // UTF-8 BOM so Vietnamese/Kanji/Umlauts render accurately in Anki
    let content = '\uFEFF';
    content += '#separator:tab\n';
    content += '#html:true\n';
    content += '#tags column:6\n';
    content += '#columns:Front\tBack\tPhonetic\tExample\tNuance\tTags\n';

    list.forEach((c) => {
      const front = c.targetWord.replace(/\t/g, ' ').replace(/\n/g, '<br>');
      const back = `<b>[${c.partOfSpeech || 'vocab'}]</b> ${c.meaningVi}`.replace(/\t/g, ' ').replace(/\n/g, '<br>');
      const phonetic = (c.phonetic || '').replace(/\t/g, ' ');
      const example = (c.exampleSentence ? `${c.exampleSentence}<br><small style="color:#888;">${c.exampleTranslation || ''}</small>` : '').replace(/\t/g, ' ').replace(/\n/g, '<br>');
      const nuance = (c.nuanceNote ? `<i>${c.nuanceNote}</i><br>${c.collocation ? `<b>Collocation:</b> ${c.collocation}` : ''}` : '').replace(/\t/g, ' ').replace(/\n/g, '<br>');
      const tagStr = (c.tags || ['DauLanguage', c.level, c.language]).join(' ').replace(/\s+/g, '_');

      content += `${front}\t${back}\t${phonetic}\t${example}\t${nuance}\t${tagStr}\n`;
    });

    const blob = new Blob([content], { type: 'text/tab-separated-values;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeDeckName = (deckName || 'DauLanguage-All-Cards').replace(/[^a-zA-Z0-9_-]/g, '_');
    a.download = `Anki-${safeDeckName}-${getTodayDateString()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    if (userProfile.soundEnabled) playChime('click');
  };

  const resetDeckProgress = (deckId: string) => {
    const today = getTodayDateString();
    setFlashcards((prev) =>
      prev.map((c) => {
        if (c.deckId !== deckId) return c;
        return {
          ...c,
          srs: {
            repetition: 0,
            intervalDays: 1,
            easeFactor: 2.5,
            dueDate: today,
            lapses: 0,
            state: 'new',
          },
        };
      })
    );
  };

  // Deck Management (Admin)
  const createDeck = (deckData: Omit<Deck, 'id'>): Deck => {
    const newDeck: Deck = {
      ...deckData,
      id: `deck-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
    };
    setDecks((prev) => [...prev, newDeck]);
    if (userProfile.soundEnabled) playChime('success');
    return newDeck;
  };

  const updateDeck = (deckId: string, partial: Partial<Deck>) => {
    setDecks((prev) =>
      prev.map((d) => (d.id === deckId ? { ...d, ...partial } : d))
    );
    if (userProfile.soundEnabled) playChime('click');
  };

  const deleteDeck = (deckId: string) => {
    setDecks((prev) => prev.filter((d) => d.id !== deckId));
    // Also remove or detach cards
    setFlashcards((prev) => prev.filter((c) => c.deckId !== deckId));
    if (userProfile.soundEnabled) playChime('click');
  };

  const getShareableLink = (paramString?: string) => {
    const base = userProfile.customAppUrl || SHARED_APP_URL || (typeof window !== 'undefined' ? window.location.origin : '');
    return paramString ? `${base}?${paramString}` : base;
  };

  const exportDataJson = () => {
    const exportData = {
      version: 3,
      exportTimestamp: new Date().toISOString(),
      userProfile,
      decks,
      flashcards,
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `linguazen-admin-backup-${getTodayDateString()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const importDataJson = (jsonStr: string): boolean => {
    try {
      const data = JSON.parse(jsonStr);
      if (data && data.userProfile && Array.isArray(data.flashcards)) {
        setUserProfileState(data.userProfile);
        if (Array.isArray(data.decks)) setDecks(data.decks);
        setFlashcards(data.flashcards);
        return true;
      }
    } catch (err) {
      console.error('Import parse error:', err);
    }
    return false;
  };

  const resetAllToDefault = () => {
    setUserProfileState(INITIAL_USER_PROFILE);
    setDecks(INITIAL_DECKS);
    setFlashcards(INITIAL_FLASHCARDS);
    localStorage.clear();
  };

  const loginWithGoogle = async () => {
    setIsCloudSyncing(true);
    setCloudSyncError(null);
    try {
      const user = await signInWithGoogle();
      const updatedProfile = {
        ...userProfile,
        name: user.displayName || userProfile.name,
        email: user.email || userProfile.email,
      };
      setUserProfileState(updatedProfile);
      await saveUserProfileToCloud(user.uid, updatedProfile, decks, flashcards);
      await syncCardsToCloud(user.uid, flashcards);
      await updatePublicProfile(user.uid, updatedProfile.xp, updatedProfile.streak, {
        displayName: user.displayName || updatedProfile.name,
        photoURL: user.photoURL || '',
      });
      setLastCloudSync(new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }));
      playChime('success');
    } catch (err: any) {
      console.error('Login error:', err);
      setCloudSyncError(err?.message || 'Đăng nhập không thành công');
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const logoutGoogle = async () => {
    try {
      await logOut();
      setFirebaseUser(null);
      setLastCloudSync(null);
      playChime('click');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const pushLocalToCloud = async (): Promise<boolean> => {
    if (!firebaseUser) return false;
    setIsCloudSyncing(true);
    setCloudSyncError(null);
    try {
      await saveUserProfileToCloud(firebaseUser.uid, userProfile, decks, flashcards);
      await syncCardsToCloud(firebaseUser.uid, flashcards);
      await updatePublicProfile(firebaseUser.uid, userProfile.xp, userProfile.streak, {
        displayName: firebaseUser.displayName || userProfile.name,
        photoURL: firebaseUser.photoURL || '',
      });
      setLastCloudSync(new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }));
      playChime('success');
      return true;
    } catch (err: any) {
      console.error('Sync to cloud error:', err);
      setCloudSyncError(err?.message || 'Lỗi khi đồng bộ lên Cloud');
      return false;
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const syncMyPublicProfile = async (): Promise<void> => {
    if (!firebaseUser?.uid) return;
    try {
      await updatePublicProfile(firebaseUser.uid, userProfile.xp, userProfile.streak, {
        displayName: firebaseUser.displayName || userProfile.name,
        photoURL: firebaseUser.photoURL || '',
      });
    } catch (err) {
      console.error('syncMyPublicProfile error:', err);
    }
  };

  const pullFromCloudStorage = async (): Promise<boolean> => {
    if (!firebaseUser) return false;
    setIsCloudSyncing(true);
    setCloudSyncError(null);
    try {
      const cloudProfile = await fetchUserProfileFromCloud(firebaseUser.uid);
      if (cloudProfile) {
        setUserProfileState((prev) => ({
          ...prev,
          ...cloudProfile,
          name: firebaseUser.displayName || cloudProfile.name || prev.name,
          email: firebaseUser.email || cloudProfile.email || prev.email,
        }));

        // Khôi phục cấu trúc thư mục và thuộc tính các bộ thẻ (decks)
        if (cloudProfile.user_decks && Array.isArray(cloudProfile.user_decks) && cloudProfile.user_decks.length > 0) {
          const reconstructedDecks: Deck[] = cloudProfile.user_decks.map((ud) => ({
            id: ud.deckId,
            title: ud.deckName,
            parentFolder: ud.parentFolder || 'root',
            color: ud.color || '#8057F5',
            language: ud.language || 'en',
            level: ud.level || 'B1',
            iconName: ud.iconName || 'BookOpen',
            description: ud.description || '',
            isMandatory: Boolean(ud.isMandatory),
            targetDueDate: ud.targetDueDate || '',
            cardCount: Array.isArray(ud.cardIds) ? ud.cardIds.length : (ud.cardCount || 0),
          }));
          setDecks((prev) => {
            const deckMap = new Map<string, Deck>();
            prev.forEach((d) => deckMap.set(d.id, d));
            reconstructedDecks.forEach((d) => deckMap.set(d.id, d));
            return Array.from(deckMap.values());
          });
        }
      }
      const cloudCards = await fetchCardsFromCloud(firebaseUser.uid);
      if (cloudCards && cloudCards.length > 0) {
        setFlashcards(cloudCards);
      }
      setLastCloudSync(new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }));
      playChime('success');
      return true;
    } catch (err: any) {
      console.error('Pull from cloud error:', err);
      setCloudSyncError(err?.message || 'Lỗi khi tải từ Cloud');
      return false;
    } finally {
      setIsCloudSyncing(false);
    }
  };

  return (
    <AppContext.Provider
      value={{
        userProfile,
        decks,
        flashcards,
        scenarios,
        mockTests,
        activeTab,
        setActiveTab,
        selectedLanguage,
        setSelectedLanguage,
        zenMode,
        setZenMode,
        dueCards,
        masteredCards,
        mandatoryCards,
        learningCards,
        gradeCard,
        addCustomCard,
        updateCard,
        deleteCard,
        markCardMastered,
        toggleCardMandatory,
        batchImportCards,
        smartUpsertBatchCards,
        exportAnkiCSV,
        resetDeckProgress,
        createDeck,
        updateDeck,
        deleteDeck,
        isAdmin,
        toggleAdminRole,
        updateUserProfile,
        recordStudyMinutes,
        updateSkillRadar,
        exportDataJson,
        importDataJson,
        resetAllToDefault,
        getShareableLink,
        buyStreakFreeze,
        leaderboardUsers,
        firebaseUser,
        isCloudSyncing,
        lastCloudSync,
        cloudSyncError,
        loginWithGoogle,
        logoutGoogle,
        pushLocalToCloud,
        pullFromCloudStorage,
        syncMyPublicProfile,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return ctx;
}
