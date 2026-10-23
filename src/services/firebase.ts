import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  writeBatch,
  getDocFromServer,
  query,
  orderBy,
  limit,
  startAfter,
  onSnapshot,
  QueryDocumentSnapshot,
  DocumentData,
  getCountFromServer,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Deck, Flashcard, LanguageCode, UserDeckSyncRecord, UserProfile } from '../types/index.ts';

// Initialize Firebase App
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// CRITICAL: Must pass databaseId
export const db = getFirestore(app, (firebaseConfig as any).firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test connection on boot
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client is offline or network restricted.');
      return false;
    }
    // If permission denied on test doc, connection is still active and responding!
    return true;
  }
}

// Auth Actions
export async function signInWithGoogle(): Promise<User> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error('Google Sign In failed:', error);
    throw error;
  }
}

export async function logOut(): Promise<void> {
  try {
    await firebaseSignOut(auth);
  } catch (error) {
    console.error('Logout failed:', error);
    throw error;
  }
}

// Cloud Sync Helpers
export async function saveUserProfileToCloud(
  userId: string,
  profile: Partial<UserProfile>,
  decksToSync?: Deck[],
  cardsForDecks?: Flashcard[]
): Promise<void> {
  const path = `users/${userId}`;
  try {
    const userDocRef = doc(db, 'users', userId);

    // Chuẩn hóa cấu trúc bộ sưu tập decks { deckId, deckName, parentFolder, color, cardIds }
    let userDecksData: UserDeckSyncRecord[] = [];
    if (decksToSync && Array.isArray(decksToSync)) {
      userDecksData = decksToSync.map((d) => ({
        deckId: d.id,
        deckName: d.title,
        parentFolder: d.parentFolder || 'root',
        color: d.color || '#8057F5',
        cardIds: (cardsForDecks || []).filter((c) => c.deckId === d.id).map((c) => c.id),
        language: d.language || 'en',
        level: d.level || 'B1',
        iconName: d.iconName || 'BookOpen',
        description: d.description || '',
        isMandatory: Boolean(d.isMandatory),
        targetDueDate: d.targetDueDate || '',
        cardCount: (cardsForDecks || []).filter((c) => c.deckId === d.id).length,
        updatedAt: new Date().toISOString(),
      }));
    } else if (profile.user_decks && Array.isArray(profile.user_decks)) {
      userDecksData = profile.user_decks;
    }

    const payload: Record<string, any> = {
      userId,
      name: profile.name || 'Học viên',
      email: profile.email || '',
      role: profile.role || 'learner',
      streak: profile.streak || 0,
      xp: profile.xp || 0,
      gemBalance: profile.gemBalance || 0,
      streakFreezeEquipped: profile.streakFreezeEquipped || 0,
      leagueTier: profile.leagueTier || 'bronze',
      lastActiveDate: profile.lastActiveDate || '',
      totalMinutesStudied: profile.totalMinutesStudied || 0,
      totalCardsReviewed: profile.totalCardsReviewed || 0,
      masteredCardsCount: profile.masteredCardsCount || 0,
      updatedAt: new Date().toISOString(),
    };

    if (userDecksData.length > 0) {
      payload.user_decks = userDecksData;
    }

    await setDoc(userDocRef, payload, { merge: true });

    // Đồng thời đồng bộ vào Sub-collection /users/{userId}/user_decks/{deckId}
    if (userDecksData.length > 0) {
      const subBatch = writeBatch(db);
      for (const deckItem of userDecksData) {
        const subDocRef = doc(db, 'users', userId, 'user_decks', deckItem.deckId);
        subBatch.set(subDocRef, deckItem, { merge: true });
      }
      await subBatch.commit().catch((err) => {
        console.warn('Sub-collection user_decks commit warning:', err);
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchUserProfileFromCloud(userId: string): Promise<Partial<UserProfile> | null> {
  const path = `users/${userId}`;
  try {
    const userDocRef = doc(db, 'users', userId);
    const snap = await getDoc(userDocRef);
    if (!snap.exists()) {
      return null;
    }

    const data = snap.data() as Partial<UserProfile>;

    // Nếu user_decks rỗng trên root document, kiểm tra sub-collection user_decks
    if (!data.user_decks || !Array.isArray(data.user_decks) || data.user_decks.length === 0) {
      try {
        const subColRef = collection(db, 'users', userId, 'user_decks');
        const subSnap = await getDocs(subColRef);
        if (!subSnap.empty) {
          const subDecks: UserDeckSyncRecord[] = [];
          subSnap.forEach((d) => {
            const item = d.data() as UserDeckSyncRecord;
            subDecks.push({
              deckId: item.deckId || d.id,
              deckName: item.deckName || 'Bộ thẻ',
              parentFolder: item.parentFolder || 'root',
              color: item.color || '#8057F5',
              cardIds: item.cardIds || [],
              language: item.language || 'en',
              level: item.level || 'B1',
              iconName: item.iconName || 'BookOpen',
              description: item.description || '',
              isMandatory: Boolean(item.isMandatory),
              targetDueDate: item.targetDueDate || '',
              cardCount: item.cardCount || 0,
            });
          });
          data.user_decks = subDecks;
        }
      } catch (subErr) {
        console.warn('Could not read user_decks subcollection:', subErr);
      }
    }

    return data;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function syncDecksToCloud(
  userId: string,
  decks: Deck[],
  cards?: Flashcard[]
): Promise<void> {
  const path = `users/${userId}/user_decks`;
  try {
    const userDocRef = doc(db, 'users', userId);
    const userDecksData: UserDeckSyncRecord[] = decks.map((d) => ({
      deckId: d.id,
      deckName: d.title,
      parentFolder: d.parentFolder || 'root',
      color: d.color || '#8057F5',
      cardIds: (cards || []).filter((c) => c.deckId === d.id).map((c) => c.id),
      language: d.language || 'en',
      level: d.level || 'B1',
      iconName: d.iconName || 'BookOpen',
      description: d.description || '',
      isMandatory: Boolean(d.isMandatory),
      targetDueDate: d.targetDueDate || '',
      cardCount: (cards || []).filter((c) => c.deckId === d.id).length,
      updatedAt: new Date().toISOString(),
    }));

    await setDoc(userDocRef, { user_decks: userDecksData, updatedAt: new Date().toISOString() }, { merge: true });

    if (userDecksData.length > 0) {
      const batch = writeBatch(db);
      for (const deckItem of userDecksData) {
        const subRef = doc(db, 'users', userId, 'user_decks', deckItem.deckId);
        batch.set(subRef, deckItem, { merge: true });
      }
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchDecksFromCloud(userId: string): Promise<Deck[]> {
  const path = `users/${userId}`;
  try {
    // 1. Thử lấy từ mảng user_decks trong document chính
    const userDocRef = doc(db, 'users', userId);
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      const data = snap.data();
      if (Array.isArray(data.user_decks) && data.user_decks.length > 0) {
        return data.user_decks.map((d: UserDeckSyncRecord) => ({
          id: d.deckId,
          title: d.deckName,
          parentFolder: d.parentFolder || 'root',
          color: d.color || '#8057F5',
          language: (d.language as LanguageCode) || 'en',
          level: d.level || 'B1',
          iconName: d.iconName || 'BookOpen',
          description: d.description || '',
          isMandatory: Boolean(d.isMandatory),
          targetDueDate: d.targetDueDate || '',
          cardCount: Array.isArray(d.cardIds) ? d.cardIds.length : (d.cardCount || 0),
        }));
      }
    }

    // 2. Dự phòng: Đọc từ Sub-collection users/{userId}/user_decks
    const colRef = collection(db, 'users', userId, 'user_decks');
    const colSnap = await getDocs(colRef);
    const decks: Deck[] = [];
    colSnap.forEach((d) => {
      const data = d.data() as UserDeckSyncRecord;
      decks.push({
        id: data.deckId || d.id,
        title: data.deckName || 'Bộ thẻ',
        parentFolder: data.parentFolder || 'root',
        color: data.color || '#8057F5',
        language: (data.language as LanguageCode) || 'en',
        level: data.level || 'B1',
        iconName: data.iconName || 'BookOpen',
        description: data.description || '',
        isMandatory: Boolean(data.isMandatory),
        targetDueDate: data.targetDueDate || '',
        cardCount: Array.isArray(data.cardIds) ? data.cardIds.length : (data.cardCount || 0),
      });
    });
    return decks;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function syncCardsToCloud(userId: string, cards: Flashcard[]): Promise<void> {
  const path = `users/${userId}/flashcards`;
  try {
    // Write batch for efficiency (up to 500 ops per batch)
    const chunks = [];
    const chunkSize = 400;
    for (let i = 0; i < cards.length; i += chunkSize) {
      chunks.push(cards.slice(i, i + chunkSize));
    }

    for (const chunk of chunks) {
      const batch = writeBatch(db);
      for (const card of chunk) {
        const cardRef = doc(db, 'users', userId, 'flashcards', card.id);
        batch.set(
          cardRef,
          {
            id: card.id,
            userId,
            deckId: card.deckId,
            language: card.language || 'en', // Lưu chính xác ngôn ngữ gốc (en, ja, zh, ko, de, es)
            targetWord: card.targetWord,
            phonetic: card.phonetic || '',
            partOfSpeech: card.partOfSpeech || 'noun',
            meaningVi: card.meaningVi || '',
            nuanceNote: card.nuanceNote || '',
            collocation: card.collocation || '',
            exampleSentence: card.exampleSentence || '',
            exampleTranslation: card.exampleTranslation || '',
            clozeSentence: card.clozeSentence || '',
            clozeAnswer: card.clozeAnswer || '',
            level: card.level || 'B1',
            isMandatory: Boolean(card.isMandatory),
            tags: card.tags || [],
            state: card.srs?.state || 'learning',
            repetition: card.srs?.repetition || 0,
            intervalDays: card.srs?.intervalDays || 1,
            easeFactor: card.srs?.easeFactor || 2.5,
            dueDate: card.srs?.dueDate || '',
            lapses: card.srs?.lapses || 0,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      }
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchCardsFromCloud(userId: string): Promise<Flashcard[]> {
  const path = `users/${userId}/flashcards`;
  try {
    const colRef = collection(db, 'users', userId, 'flashcards');
    const snap = await getDocs(colRef);
    const cards: Flashcard[] = [];
    snap.forEach((d) => {
      const data = d.data();
      cards.push({
        id: data.id || d.id,
        deckId: data.deckId || 'custom',
        language: (data.language as LanguageCode) || 'en', // Giữ nguyên ngôn ngữ gốc từ Cloud
        targetWord: data.targetWord,
        phonetic: data.phonetic || '',
        partOfSpeech: data.partOfSpeech || 'noun',
        meaningVi: data.meaningVi || '',
        nuanceNote: data.nuanceNote || '',
        collocation: data.collocation || '',
        exampleSentence: data.exampleSentence || '',
        exampleTranslation: data.exampleTranslation || '',
        clozeSentence: data.clozeSentence || '',
        clozeAnswer: data.clozeAnswer || '',
        level: (data.level as any) || 'B1',
        isMandatory: Boolean(data.isMandatory),
        tags: Array.isArray(data.tags) ? data.tags : [],
        srs: {
          repetition: data.repetition || 0,
          intervalDays: data.intervalDays || 1,
          easeFactor: data.easeFactor || 2.5,
          dueDate: data.dueDate || new Date().toISOString().split('T')[0],
          lapses: data.lapses || 0,
          state: data.state || 'learning',
        },
      });
    });
    return cards;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export interface RealStudent {
  userId: string;
  name: string;
  email: string;
  streak: number;
  xp: number;
  lastActiveDate: string;
  gemBalance?: number;
  role?: string;
  updatedAt?: string;
}

export interface PaginatedStudentsResult {
  students: RealStudent[];
  firstDoc: QueryDocumentSnapshot<DocumentData> | null;
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
  pageSize: number;
}

/**
 * Lấy danh sách học sinh theo từng trang (Pagination) sử dụng limit(20) và startAfter()
 * Giúp tối ưu hóa tốc độ tải và tiết kiệm 95% chi phí đọc dữ liệu trên Firestore
 */
export async function fetchRealStudents(
  pageSize: number = 20,
  startAfterDoc?: QueryDocumentSnapshot<DocumentData> | null
): Promise<PaginatedStudentsResult> {
  const path = 'users';
  try {
    const colRef = collection(db, 'users');
    let q = query(colRef, limit(pageSize));

    if (startAfterDoc) {
      q = query(colRef, startAfter(startAfterDoc), limit(pageSize));
    }

    const snap = await getDocs(q);
    const students: RealStudent[] = [];
    
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      students.push({
        userId: docSnap.id,
        name: data.name || (data.email ? data.email.split('@')[0] : 'Học viên'),
        email: data.email || 'Chưa có email',
        streak: typeof data.streak === 'number' ? data.streak : 0,
        xp: typeof data.xp === 'number' ? data.xp : 0,
        lastActiveDate: data.lastActiveDate || (data.updatedAt ? data.updatedAt.split('T')[0] : 'Hôm nay'),
        gemBalance: typeof data.gemBalance === 'number' ? data.gemBalance : 0,
        role: data.role || 'learner',
        updatedAt: data.updatedAt || '',
      });
    });

    const docs = snap.docs;
    const firstDoc = docs.length > 0 ? docs[0] : null;
    const lastDoc = docs.length > 0 ? docs[docs.length - 1] : null;
    const hasMore = docs.length === pageSize;

    return {
      students,
      firstDoc,
      lastDoc,
      hasMore,
      pageSize,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

/**
 * Lấy tổng số lượng học sinh trong toàn bộ hệ thống bằng aggregation getCountFromServer()
 */
export async function getStudentsTotalCount(): Promise<number> {
  try {
    const colRef = collection(db, 'users');
    const snap = await getCountFromServer(colRef);
    return snap.data().count;
  } catch (err) {
    console.warn('Lỗi khi lấy tổng số học sinh:', err);
    return 0;
  }
}

export interface PublicProfile {
  userId: string;
  displayName: string;
  photoURL?: string;
  xp: number;
  streak: number;
  updatedAt?: string;
}

/**
 * Cập nhật điểm XP, chuỗi Streak và thông tin hiển thị của học sinh vào 'public_profiles/{userId}'
 */
export async function updatePublicProfile(
  uid: string,
  xp: number,
  streak: number,
  extra?: { displayName?: string; photoURL?: string }
): Promise<void> {
  if (!uid) return;
  const path = `public_profiles/${uid}`;
  try {
    const profileRef = doc(db, 'public_profiles', uid);
    const currentUser = auth.currentUser;
    const displayName = extra?.displayName || currentUser?.displayName || 'Học viên Đậu';
    const photoURL = extra?.photoURL || currentUser?.photoURL || '';

    await setDoc(
      profileRef,
      {
        userId: uid,
        displayName,
        photoURL,
        xp: Number(xp) || 0,
        streak: Number(streak) || 0,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Lấy Top 50 học sinh có điểm XP cao nhất từ bộ sưu tập 'public_profiles'
 */
export async function fetchLeaderboardTop(limitCount: number = 50): Promise<PublicProfile[]> {
  const path = 'public_profiles';
  try {
    const q = query(
      collection(db, 'public_profiles'),
      orderBy('xp', 'desc'),
      limit(limitCount)
    );
    const snap = await getDocs(q);
    const profiles: PublicProfile[] = [];
    snap.forEach((d) => {
      const data = d.data();
      profiles.push({
        userId: d.id,
        displayName: data.displayName || 'Học viên',
        photoURL: data.photoURL || '',
        xp: typeof data.xp === 'number' ? data.xp : 0,
        streak: typeof data.streak === 'number' ? data.streak : 0,
        updatedAt: data.updatedAt || '',
      });
    });
    return profiles;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

/**
 * Lắng nghe bảng xếp hạng thời gian thực (Real-time listener)
 */
export function subscribeToLeaderboardTop(
  callback: (profiles: PublicProfile[]) => void,
  limitCount: number = 50
): () => void {
  const q = query(
    collection(db, 'public_profiles'),
    orderBy('xp', 'desc'),
    limit(limitCount)
  );

  return onSnapshot(
    q,
    (snap) => {
      const profiles: PublicProfile[] = [];
      snap.forEach((d) => {
        const data = d.data();
        profiles.push({
          userId: d.id,
          displayName: data.displayName || 'Học viên',
          photoURL: data.photoURL || '',
          xp: typeof data.xp === 'number' ? data.xp : 0,
          streak: typeof data.streak === 'number' ? data.streak : 0,
          updatedAt: data.updatedAt || '',
        });
      });
      callback(profiles);
    },
    (err) => {
      console.warn('Realtime leaderboard subscription error:', err);
    }
  );
}
