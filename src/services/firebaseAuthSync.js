/**
 * ==============================================================================
 * MODULE ĐỒNG BỘ DỮ LIỆU ĐÁM MÂY: FIREBASE AUTH & FIRESTORE (SDK v10+ Modular)
 * Ứng dụng: Đậu Language (Nền tảng học ngoại ngữ cho Học sinh / Sinh viên)
 * ==============================================================================
 * Các tính năng chính:
 * 1. Google Authentication (Đăng nhập nhanh 1 chạm bằng Google Auth Provider).
 * 2. Firestore Sync (Tạo tài khoản mới, lưu trữ Streak & Từ vựng, tải dữ liệu).
 * 3. Tự động gom & chuyển đổi (Migrate) dữ liệu cũ từ localStorage lên Cloud.
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';

// -----------------------------------------------------------------------------
// 1. CẤU HÌNH FIREBASE (Thay thế bằng config từ Firebase Console của dự án bạn)
// -----------------------------------------------------------------------------
const firebaseConfig = {
  apiKey: import.meta.env?.VITE_FIREBASE_API_KEY || "YOUR_API_KEY",
  authDomain: import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN || "your-app.firebaseapp.com",
  projectId: import.meta.env?.VITE_FIREBASE_PROJECT_ID || "your-app-id",
  storageBucket: import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET || "your-app.appspot.com",
  messagingSenderId: import.meta.env?.VITE_FIREBASE_MESSAGING_SENDER_ID || "1234567890",
  appId: import.meta.env?.VITE_FIREBASE_APP_ID || "1:1234567890:web:abcdef123456",
};

// Khởi tạo Firebase App (Tránh duplicate khi reload ứng dụng)
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// Cấu hình Google Provider để luôn nhắc chọn tài khoản nếu cần
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

// Các key lưu trữ trong localStorage của ứng dụng trước khi lên Cloud
export const LOCAL_STORAGE_KEYS = {
  PROFILE: 'dau_user_profile',
  STREAK: 'dau_streak_count',
  FLASHCARDS: 'dau_learned_words',
  XP: 'dau_user_xp',
  LAST_ACTIVE: 'dau_last_active_date',
};

// -----------------------------------------------------------------------------
// 2. AUTHENTICATION: ĐĂNG NHẬP GOOGLE & ĐĂNG XUẤT
// -----------------------------------------------------------------------------

/**
 * Đăng nhập nhanh cho học sinh/sinh viên bằng tài khoản Google thông qua popup.
 * @returns {Promise<import('firebase/auth').User>} Đối tượng người dùng Firebase
 */
export async function signInWithGoogle() {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    console.log(`[Auth] Đăng nhập Google thành công: ${user.displayName} (${user.email})`);
    return user;
  } catch (error) {
    console.error('[Auth Error] Đăng nhập Google thất bại:', error);
    throw error;
  }
}

/**
 * Đăng xuất tài khoản người dùng khỏi hệ thống.
 */
export async function logoutUser() {
  try {
    await signOut(auth);
    console.log('[Auth] Người dùng đã đăng xuất.');
  } catch (error) {
    console.error('[Auth Error] Đăng xuất thất bại:', error);
    throw error;
  }
}

// -----------------------------------------------------------------------------
// 3. FIRESTORE: ĐỒNG BỘ DỮ LIỆU USER, STREAK & TỪ VỰNG
// -----------------------------------------------------------------------------

/**
 * Kiểm tra xem sinh viên đã có bản ghi trong collection `users` chưa.
 * - Nếu chưa có: Khởi tạo profile mặc định cho sinh viên mới.
 * - Nếu đã có: Trả về dữ liệu đám mây hiện hữu.
 *
 * @param {import('firebase/auth').User} user Đối tượng User từ Firebase Auth
 * @returns {Promise<{isNewUser: boolean, data: object}>}
 */
export async function checkOrCreateUser(user) {
  if (!user || !user.uid) throw new Error('Yêu cầu thông tin User hợp lệ.');

  const userDocRef = doc(db, 'users', user.uid);
  const userSnapshot = await getDoc(userDocRef);

  if (!userSnapshot.exists()) {
    console.log(`[Firestore] Tài khoản mới! Đang khởi tạo bản ghi cho UID: ${user.uid}`);
    const initialUserData = {
      uid: user.uid,
      displayName: user.displayName || 'Học viên Đậu Language',
      email: user.email || '',
      photoURL: user.photoURL || '',
      streak: 0,
      streakFreezeCount: 1, // Tặng 1 lượt đóng băng chuỗi cho tân thủ
      xp: 0,
      gemBalance: 50,       // Tặng 50 Đậu thần ban đầu
      leagueTier: 'bronze',  // Hạng khởi đầu: Đồng
      learnedWords: [],     // Danh sách từ vựng rỗng
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastActiveDate: new Date().toISOString().split('T')[0],
    };

    await setDoc(userDocRef, initialUserData);
    return { isNewUser: true, data: initialUserData };
  }

  console.log(`[Firestore] Đã tìm thấy dữ liệu đám mây cho UID: ${user.uid}`);
  return { isNewUser: false, data: userSnapshot.data() };
}

/**
 * Lưu tiến trình học (Streak, Điểm XP, Danh sách từ vựng đã học) lên Firestore.
 * Sử dụng { merge: true } để không làm mất các trường dữ liệu khác.
 *
 * @param {string} userId - UID của học sinh (từ Firebase Auth)
 * @param {object} progressData - Dữ liệu cần đồng bộ
 * @param {number} [progressData.streak] - Số ngày streak hiện tại
 * @param {Array} [progressData.learnedWords] - Danh sách từ vựng/thẻ SRS
 * @param {number} [progressData.xp] - Tổng điểm kinh nghiệm
 * @param {number} [progressData.gemBalance] - Số dư tiền ảo/kim cương
 * @param {string} [progressData.lastActiveDate] - Ngày học gần nhất (YYYY-MM-DD)
 */
export async function saveUserProgress(userId, progressData) {
  if (!userId) throw new Error('userId không được để trống.');

  try {
    const userDocRef = doc(db, 'users', userId);

    const payload = {
      ...progressData,
      updatedAt: serverTimestamp(),
    };

    // Lưu vào collection `users` với ID là userId
    await setDoc(userDocRef, payload, { merge: true });
    console.log(`[Firestore] Đồng bộ tiến trình lên Cloud thành công cho user: ${userId}`);
    return true;
  } catch (error) {
    console.error('[Firestore Error] Lỗi khi lưu tiến trình:', error);
    throw error;
  }
}

/**
 * Lấy toàn bộ tiến trình học của học sinh từ Cloud Firestore về thiết bị mới.
 *
 * @param {string} userId - UID của học sinh
 * @returns {Promise<object|null>} Trả về object dữ liệu hoặc null nếu chưa có
 */
export async function getUserProgress(userId) {
  if (!userId) throw new Error('userId không được để trống.');

  try {
    const userDocRef = doc(db, 'users', userId);
    const snap = await getDoc(userDocRef);

    if (snap.exists()) {
      const data = snap.data();
      console.log(`[Firestore] Lấy tiến trình thành công: Streak ${data.streak || 0} ngày, ${data.learnedWords?.length || 0} từ vựng.`);
      return data;
    } else {
      console.warn(`[Firestore] Chưa tìm thấy bản ghi cho user: ${userId}`);
      return null;
    }
  } catch (error) {
    console.error('[Firestore Error] Lỗi khi đọc tiến trình từ Firestore:', error);
    throw error;
  }
}

// -----------------------------------------------------------------------------
// 4. CHUYỂN ĐỔI DỮ LIỆU CŨ: LOCALSTORAGE -> FIRESTORE MIGRATION
// -----------------------------------------------------------------------------

/**
 * Tự động gom dữ liệu cũ từ localStorage khi người dùng đăng nhập lần đầu,
 * sau đó đẩy đồng bộ lên Firestore để bảo toàn thành tích học tập.
 *
 * @param {string} userId - UID của người dùng vừa đăng nhập
 * @returns {Promise<boolean>} Trả về true nếu đã di chuyển dữ liệu thành công
 */
export async function migrateLocalDataToFirestore(userId) {
  try {
    // 1. Gom dữ liệu cũ từ các key localStorage
    const localStreakRaw = localStorage.getItem(LOCAL_STORAGE_KEYS.STREAK);
    const localWordsRaw = localStorage.getItem(LOCAL_STORAGE_KEYS.FLASHCARDS);
    const localXpRaw = localStorage.getItem(LOCAL_STORAGE_KEYS.XP);
    const localLastActive = localStorage.getItem(LOCAL_STORAGE_KEYS.LAST_ACTIVE);

    const localStreak = localStreakRaw ? parseInt(localStreakRaw, 10) : 0;
    const localXp = localXpRaw ? parseInt(localXpRaw, 10) : 0;
    let localWords = [];

    if (localWordsRaw) {
      try {
        localWords = JSON.parse(localWordsRaw);
      } catch (e) {
        console.warn('Lỗi parse danh sách từ vựng localStorage:', e);
      }
    }

    // Nếu trên máy không có dữ liệu học tập nào đáng kể, bỏ qua migration
    const hasLocalData = localStreak > 0 || localXp > 0 || (Array.isArray(localWords) && localWords.length > 0);
    if (!hasLocalData) {
      console.log('[Migration] Không có dữ liệu cũ trong localStorage cần chuyển đổi.');
      return false;
    }

    console.log(`[Migration] Phát hiện dữ liệu offline cũ: Streak ${localStreak} ngày, ${localWords.length} từ vựng, ${localXp} XP.`);

    // 2. Lấy dữ liệu hiện tại trên Cloud để giải quyết xung đột (Conflict Resolution)
    const cloudData = await getUserProgress(userId);

    // Chiến lược hợp nhất thông minh: Giữ lại giá trị lớn hơn hoặc hợp nhất mảng từ
    const mergedStreak = Math.max(localStreak, cloudData?.streak || 0);
    const mergedXp = Math.max(localXp, cloudData?.xp || 0);

    // Hợp nhất danh sách từ vựng (Tránh trùng từ dựa vào id hoặc targetWord)
    const cloudWords = Array.isArray(cloudData?.learnedWords) ? cloudData.learnedWords : [];
    const wordMap = new Map();

    // Nạp từ trên Cloud vào Map trước
    cloudWords.forEach((word) => {
      const key = word.id || word.targetWord || JSON.stringify(word);
      wordMap.set(key, word);
    });

    // Nạp thêm từ từ máy cục bộ (nếu chưa có hoặc có tiến độ mới hơn)
    localWords.forEach((word) => {
      const key = word.id || word.targetWord || JSON.stringify(word);
      if (!wordMap.has(key)) {
        wordMap.set(key, word);
      }
    });

    const mergedWords = Array.from(wordMap.values());

    // 3. Đẩy dữ liệu đã hợp nhất lên Cloud Firestore
    await saveUserProgress(userId, {
      streak: mergedStreak,
      xp: mergedXp,
      learnedWords: mergedWords,
      lastActiveDate: localLastActive || new Date().toISOString().split('T')[0],
      migratedFromLocalStorageAt: new Date().toISOString(),
    });

    // 4. Đánh dấu đã chuyển đổi thành công trong localStorage
    localStorage.setItem('dau_migrated_to_cloud', 'true');
    console.log('[Migration] Đã chuyển đổi và hợp nhất dữ liệu localStorage lên Firestore thành công! 🎉');
    return true;
  } catch (error) {
    console.error('[Migration Error] Di chuyển dữ liệu thất bại:', error);
    return false;
  }
}

// -----------------------------------------------------------------------------
// 5. HÀM ĐIỀU PHỐI ĐĂNG NHẬP TỔNG HỢP (ALL-IN-ONE FLOW)
// -----------------------------------------------------------------------------

/**
 * Luồng hoàn chỉnh xử lý khi học sinh bấm nút "Đăng nhập Google":
 * 1. Gọi Google Popup Auth.
 * 2. Kiểm tra/Tạo User trên Firestore.
 * 3. Tự động chuyển đổi dữ liệu localStorage cũ lên Cloud.
 * 4. Tải dữ liệu đầy đủ về app để render UI.
 *
 * @returns {Promise<{user: object, progress: object}>}
 */
export async function handleCompleteGoogleLogin() {
  // Bước 1: Đăng nhập Google
  const user = await signInWithGoogle();

  // Bước 2: Kiểm tra hoặc tạo bản ghi trên Firestore
  await checkOrCreateUser(user);

  // Bước 3: Chuyển đổi dữ liệu offline cũ nếu có
  await migrateLocalDataToFirestore(user.uid);

  // Bước 4: Lấy dữ liệu mới nhất trên Firestore về
  const latestProgress = await getUserProgress(user.uid);

  return {
    user,
    progress: latestProgress,
  };
}
