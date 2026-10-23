/**
 * ==============================================================================
 * ĐẬU LANGUAGE - SUPABASE CLIENT INTEGRATION SCRIPT
 * ==============================================================================
 * File: script.js
 * Mô tả: Thay thế cơ chế lưu trữ cục bộ (localStorage) sang Supabase Cloud (PostgreSQL miễn phí)
 * Hỗ trợ: Chạy trực tiếp trên Web tĩnh (Static HTML/JS), có cơ chế Fallback an toàn không làm hỏng UI.
 *
 * CÁCH NHÚNG VÀO FILE HTML CỦA BẠN (Đặt trước thẻ đóng </body>):
 * ------------------------------------------------------------------------------
 * <!-- 1. Thư viện Supabase CDN chính thức -->
 * <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
 *
 * <!-- 2. File script logic của bạn -->
 * <script src="script.js"></script>
 * ==============================================================================
 */

// ==========================================
// 1. CẤU HÌNH SUPABASE (HÃY ĐIỀN THÔNG TIN CỦA BẠN VÀO ĐÂY)
// ==========================================
// Lấy tại: https://supabase.com -> Chọn Dự án -> Settings (Biểu tượng răng cưa) -> API
const SUPABASE_URL = ''; // Ví dụ: 'https://xyzcompany.supabase.co'
const SUPABASE_ANON_KEY = ''; // Ví dụ: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'

// Khởi tạo Supabase Client toàn cục
let supabaseClient = null;

/**
 * Hàm khởi tạo kết nối Supabase
 * Tự động kiểm tra thư viện CDN và cấu hình URL/Key
 */
function initSupabase() {
  if (typeof window.supabase === 'undefined') {
    console.warn(
      '⚠️ Thư viện Supabase CDN chưa được tải! Vui lòng thêm thẻ: <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script> vào file index.html'
    );
    return null;
  }

  // Nếu người dùng chưa điền vào code, kiểm tra xem có lưu tạm trong localStorage không
  const activeUrl = SUPABASE_URL || localStorage.getItem('dau_supabase_url');
  const activeKey = SUPABASE_ANON_KEY || localStorage.getItem('dau_supabase_anon_key');

  if (!activeUrl || !activeKey) {
    console.warn(
      '⚠️ Supabase URL hoặc Anon Key đang để trống. Hệ thống sẽ tạm thời sử dụng LocalStorage để giữ giao diện (UI) hoạt động bình thường.'
    );
    return null;
  }

  try {
    supabaseClient = window.supabase.createClient(activeUrl, activeKey);
    console.log('✅ Đã kết nối thành công với Supabase Cloud Database!');
    return supabaseClient;
  } catch (error) {
    console.error('❌ Lỗi khởi tạo Supabase Client:', error);
    return null;
  }
}

// Khởi chạy kết nối ngay khi file script được tải
initSupabase();

// ==========================================
// 2. CÁC HÀM XỬ LÝ CHUỖI NGÀY HỌC (STREAK)
// ==========================================

/**
 * Lưu tiến trình Streak của học sinh lên Supabase
 * @param {string} userId - Mã định danh sinh viên (ID hoặc Email)
 * @param {number|object} streakData - Số ngày Streak hoặc object { streak: 5, xp: 120, lastActiveDate: '2026-10-20' }
 * @returns {Promise<boolean>} Kết quả lưu thành công hay thất bại
 */
async function saveStreak(userId, streakData) {
  if (!userId) {
    console.error('saveStreak: Thiếu userId!');
    return false;
  }

  // Chuẩn hóa dữ liệu đầu vào (hỗ trợ cả truyền số nguyên lẫn object)
  const todayStr = new Date().toISOString().split('T')[0];
  const payload = {
    user_id: String(userId),
    streak: typeof streakData === 'number' ? streakData : (streakData.streak ?? 1),
    xp: typeof streakData === 'object' && streakData.xp !== undefined ? streakData.xp : 0,
    last_active_date: typeof streakData === 'object' && streakData.lastActiveDate ? streakData.lastActiveDate : todayStr,
    updated_at: new Date().toISOString(),
  };

  // 1. Luôn lưu song song vào LocalStorage để làm bộ đệm (Cache) giúp UI phản hồi tức thì
  localStorage.setItem(`streak_${userId}`, JSON.stringify(payload));
  updateStreakUI(payload.streak);

  // 2. Đẩy dữ liệu trực tiếp lên bảng 'user_streaks' trên Supabase
  if (!supabaseClient) {
    console.log('ℹ️ Đang lưu Streak vào LocalStorage (chưa có kết nối Supabase).');
    return true;
  }

  try {
    const { data, error } = await supabaseClient
      .from('user_streaks')
      .upsert(payload, { onConflict: 'user_id' });

    if (error) {
      console.error('❌ Lỗi Supabase saveStreak:', error.message);
      return false;
    }

    console.log(`🔥 Đã đồng bộ Streak lên Supabase thành công: ${payload.streak} ngày cho user [${userId}]`);
    return true;
  } catch (err) {
    console.error('❌ Ngoại lệ khi gọi saveStreak:', err);
    return false;
  }
}

/**
 * Lấy số ngày Streak của học sinh từ Supabase
 * @param {string} userId - Mã sinh viên
 * @returns {Promise<object>} Dữ liệu Streak { streak, xp, lastActiveDate }
 */
async function getStreak(userId) {
  if (!userId) return { streak: 0, xp: 0, lastActiveDate: null };

  // Dữ liệu mặc định lấy từ bộ nhớ đệm LocalStorage trước
  let cachedData = { streak: 0, xp: 0, lastActiveDate: null };
  const localStr = localStorage.getItem(`streak_${userId}`);
  if (localStr) {
    try {
      cachedData = JSON.parse(localStr);
    } catch (e) {
      // Bỏ qua lỗi parse
    }
  }

  if (!supabaseClient) {
    updateStreakUI(cachedData.streak);
    return cachedData;
  }

  try {
    const { data, error } = await supabaseClient
      .from('user_streaks')
      .select('streak, xp, last_active_date')
      .eq('user_id', String(userId))
      .maybeSingle();

    if (error) {
      console.warn('⚠️ Lỗi Supabase getStreak, sử dụng dữ liệu đệm local:', error.message);
      updateStreakUI(cachedData.streak);
      return cachedData;
    }

    if (data) {
      const result = {
        streak: data.streak || 0,
        xp: data.xp || 0,
        lastActiveDate: data.last_active_date,
      };

      // Cập nhật lại cache và giao diện
      localStorage.setItem(`streak_${userId}`, JSON.stringify(result));
      updateStreakUI(result.streak);
      return result;
    }

    // Nếu người dùng mới chưa có bản ghi trên DB
    updateStreakUI(cachedData.streak);
    return cachedData;
  } catch (err) {
    console.error('❌ Lỗi ngoại lệ khi getStreak:', err);
    updateStreakUI(cachedData.streak);
    return cachedData;
  }
}

// ==========================================
// 3. CÁC HÀM XỬ LÝ TỪ VỰNG ĐÃ HỌC (LEARNED WORDS)
// ==========================================

/**
 * Lưu một từ vựng vừa học vào Supabase
 * @param {string} userId - Mã sinh viên
 * @param {object} wordObj - Thông tin từ vựng: { word, meaning, level, language, repetitions, isMastered }
 * @returns {Promise<boolean>}
 */
async function saveLearnedWord(userId, wordObj) {
  if (!userId || !wordObj || !wordObj.word) {
    console.error('saveLearnedWord: Dữ liệu từ vựng không hợp lệ!');
    return false;
  }

  const payload = {
    user_id: String(userId),
    word: String(wordObj.word).trim(),
    meaning: wordObj.meaning || wordObj.meaningVi || '',
    level: wordObj.level || 'B1',
    language: wordObj.language || 'en',
    repetitions: wordObj.repetitions || 1,
    is_mastered: Boolean(wordObj.isMastered ?? wordObj.mastered),
    last_reviewed_at: new Date().toISOString(),
  };

  // Cập nhật LocalStorage trước để giao diện tức thì
  const localList = getLocalLearnedWords(userId);
  const existingIdx = localList.findIndex((item) => item.word.toLowerCase() === payload.word.toLowerCase());
  if (existingIdx >= 0) {
    localList[existingIdx] = { ...localList[existingIdx], ...payload };
  } else {
    localList.unshift(payload);
  }
  localStorage.setItem(`learned_words_${userId}`, JSON.stringify(localList));
  renderLearnedWordsUI(localList);

  if (!supabaseClient) {
    console.log(`ℹ️ Đã lưu từ "${payload.word}" vào LocalStorage.`);
    return true;
  }

  try {
    const { error } = await supabaseClient
      .from('learned_vocabulary')
      .upsert(payload, { onConflict: 'user_id, word' });

    if (error) {
      console.error(`❌ Lỗi Supabase khi lưu từ "${payload.word}":`, error.message);
      return false;
    }

    console.log(`📚 Đã lưu từ vựng lên Supabase: "${payload.word}" cho user [${userId}]`);
    return true;
  } catch (err) {
    console.error('❌ Lỗi ngoại lệ khi saveLearnedWord:', err);
    return false;
  }
}

/**
 * Lấy toàn bộ danh sách từ vựng đã học của sinh viên từ Supabase
 * @param {string} userId - Mã sinh viên
 * @returns {Promise<Array>} Danh sách các từ vựng đã học
 */
async function getLearnedWords(userId) {
  if (!userId) return [];

  // Lấy dữ liệu đệm từ LocalStorage để không gián đoạn giao diện khi tải
  const localList = getLocalLearnedWords(userId);
  renderLearnedWordsUI(localList);

  if (!supabaseClient) {
    return localList;
  }

  try {
    const { data, error } = await supabaseClient
      .from('learned_vocabulary')
      .select('word, meaning, level, language, repetitions, is_mastered, last_reviewed_at')
      .eq('user_id', String(userId))
      .order('last_reviewed_at', { ascending: false });

    if (error) {
      console.warn('⚠️ Lỗi Supabase getLearnedWords, trả về dữ liệu cache:', error.message);
      return localList;
    }

    if (data && data.length > 0) {
      // Cập nhật lại LocalStorage và vẽ lại UI
      localStorage.setItem(`learned_words_${userId}`, JSON.stringify(data));
      renderLearnedWordsUI(data);
      return data;
    }

    return localList;
  } catch (err) {
    console.error('❌ Lỗi ngoại lệ khi getLearnedWords:', err);
    return localList;
  }
}

/**
 * Hàm hỗ trợ lấy danh sách từ vựng từ bộ nhớ tạm LocalStorage
 */
function getLocalLearnedWords(userId) {
  try {
    const raw = localStorage.getItem(`learned_words_${userId}`);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

// ==========================================
// 4. TIỆN ÍCH CẬP NHẬT GIAO DIỆN (UI BINDINGS)
// An toàn: Tự động kiểm tra phần tử HTML, nếu không có sẽ bỏ qua không gây lỗi
// ==========================================

/**
 * Cập nhật số ngày Streak lên màn hình
 */
function updateStreakUI(streakCount) {
  const count = Number(streakCount) || 0;

  // Tìm các thẻ HTML thông dụng trong dự án
  const streakElements = [
    document.getElementById('user-streak'),
    document.getElementById('streak-count'),
    document.getElementById('current-streak'),
    document.querySelector('.streak-display'),
    document.querySelector('[data-streak]'),
  ];

  streakElements.forEach((el) => {
    if (el) {
      el.textContent = `${count} ngày`;
      el.setAttribute('data-streak-value', count);
    }
  });
}

/**
 * Hiển thị danh sách từ đã học lên giao diện (nếu có container)
 */
function renderLearnedWordsUI(wordsList) {
  const container =
    document.getElementById('learned-words-list') ||
    document.getElementById('vocabulary-container') ||
    document.querySelector('.vocab-list');

  const countBadge =
    document.getElementById('learned-words-count') ||
    document.getElementById('total-words');

  if (countBadge && Array.isArray(wordsList)) {
    countBadge.textContent = wordsList.length;
  }

  // Nếu giao diện có vùng chứa danh sách từ vựng tĩnh
  if (container && Array.isArray(wordsList)) {
    if (wordsList.length === 0) {
      container.innerHTML = `
        <div class="p-4 text-center text-gray-400 text-sm">
          Chưa có từ vựng nào được ghi nhận. Hãy bắt đầu học ngay!
        </div>
      `;
      return;
    }

    container.innerHTML = wordsList
      .slice(0, 50) // Hiển thị 50 từ gần nhất
      .map(
        (item) => `
        <div class="flex items-center justify-between p-3 border-b border-gray-700 hover:bg-gray-800/50 transition">
          <div>
            <span class="font-bold text-emerald-400 text-base">${item.word}</span>
            <span class="text-xs bg-gray-700 text-gray-300 px-1.5 py-0.5 rounded ml-2">${item.level || 'B1'}</span>
            <p class="text-xs text-gray-300 mt-0.5">${item.meaning || 'Đang cập nhật'}</p>
          </div>
          <div class="text-right">
            <span class="text-xs ${item.is_mastered ? 'text-emerald-400' : 'text-amber-400'} font-medium">
              ${item.is_mastered ? '✓ Đã thuộc' : 'Đang học'}
            </span>
          </div>
        </div>
      `
      )
      .join('');
  }
}

// Xuất các hàm ra phạm vi toàn cục (window) để có thể gọi từ bất kỳ đâu trong HTML
window.saveStreak = saveStreak;
window.getStreak = getStreak;
window.saveLearnedWord = saveLearnedWord;
window.getLearnedWords = getLearnedWords;
window.initSupabase = initSupabase;
