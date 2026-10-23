/**
 * Thuật toán tính độ tương đồng chuỗi & chấm điểm phát âm (String Similarity Engine)
 * Chi phí 0đ - Chạy 100% Client-side bằng Levenshtein Distance & Needleman-Wunsch Alignment
 */

export interface CharacterDiff {
  char: string;
  status: 'correct' | 'incorrect';
}

export interface WordDiff {
  word: string;
  status: 'correct' | 'near' | 'incorrect';
  spoken?: string;
}

export interface PronunciationScoreResult {
  accuracy: number; // 0 - 100 (%)
  targetText: string;
  spokenText: string;
  characterDiffs: CharacterDiff[];
  wordDiffs: WordDiff[];
  feedbackMessage: string;
  gradeLevel: 'excellent' | 'good' | 'average' | 'poor';
}

/**
 * Chuẩn hóa chuỗi văn bản (Bỏ dấu câu, chuyển chữ thường, loại bỏ khoảng trắng thừa)
 */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD') // Tách dấu
    .replace(/[\u0300-\u036f]/g, '') // Bỏ dấu tiếng Việt nếu có để so sánh ngữ âm cốt lõi
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"'…–—]/g, '') // Bỏ dấu câu
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 1. Thuật toán Levenshtein Distance tính số bước biến đổi tối thiểu (Chèn, Xóa, Thay thế)
 */
export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1, // Xóa
        dp[i][j - 1] + 1, // Chèn
        dp[i - 1][j - 1] + cost // Thay thế
      );
    }
  }

  return dp[m][n];
}

/**
 * 2. So khớp từng ký tự (Character-Level Diff)
 * Dùng ma trận quy hoạch động để bôi xanh (đúng) và bôi đỏ (sai/thiếu) từng chữ cái của từ gốc
 */
export function alignCharacterDiff(target: string, spoken: string): CharacterDiff[] {
  const tClean = target.toLowerCase().trim();
  const sClean = spoken.toLowerCase().trim();

  const m = tClean.length;
  const n = sClean.length;

  if (m === 0) return [];
  if (n === 0) {
    return target.split('').map((char) => ({ char, status: 'incorrect' }));
  }

  // Bảng quy hoạch động
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = tClean[i - 1] === sClean[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }

  // Truy vết ngược (Backtracking) để xác định từng ký tự đúng hay sai
  let i = m;
  let j = n;
  const result: CharacterDiff[] = [];

  while (i > 0) {
    const originalChar = target[i - 1];
    if (j > 0 && tClean[i - 1] === sClean[j - 1]) {
      result.unshift({ char: originalChar, status: 'correct' });
      i--;
      j--;
    } else {
      // Xác định bước nào tạo ra chi phí tối thiểu
      const sub = (i > 0 && j > 0) ? dp[i - 1][j - 1] : Infinity;
      const del = i > 0 ? dp[i - 1][j] : Infinity;
      const ins = j > 0 ? dp[i][j - 1] : Infinity;

      if (sub <= del && sub <= ins && j > 0) {
        result.unshift({ char: originalChar, status: 'incorrect' });
        i--;
        j--;
      } else if (del <= ins) {
        result.unshift({ char: originalChar, status: 'incorrect' });
        i--;
      } else {
        j--;
      }
    }
  }

  return result;
}

/**
 * 3. So khớp từng từ (Word-Level Diff) cho các câu dài hoặc thành ngữ
 */
export function alignWordDiff(targetSentence: string, spokenSentence: string): WordDiff[] {
  const targetWords = targetSentence.trim().split(/\s+/);
  const spokenWords = spokenSentence.trim().split(/\s+/);

  return targetWords.map((tWord, idx) => {
    const sWord = spokenWords[idx] || '';
    const normT = normalizeText(tWord);
    const normS = normalizeText(sWord);

    if (normT === normS) {
      return { word: tWord, status: 'correct', spoken: sWord };
    }

    const dist = levenshteinDistance(normT, normS);
    const maxLen = Math.max(normT.length, normS.length);
    const sim = maxLen > 0 ? (maxLen - dist) / maxLen : 0;

    if (sim >= 0.75) {
      return { word: tWord, status: 'near', spoken: sWord };
    }
    return { word: tWord, status: 'incorrect', spoken: sWord };
  });
}

/**
 * 4. Hàm chấm điểm phát âm toàn diện (Main Pronunciation Evaluator)
 */
export function scorePronunciation(target: string, spoken: string): PronunciationScoreResult {
  const normTarget = normalizeText(target);
  const normSpoken = normalizeText(spoken);

  if (!normSpoken) {
    return {
      accuracy: 0,
      targetText: target,
      spokenText: '',
      characterDiffs: target.split('').map((char) => ({ char, status: 'incorrect' })),
      wordDiffs: target.split(/\s+/).map((word) => ({ word, status: 'incorrect' })),
      feedbackMessage: 'Chưa phát hiện được giọng nói. Hãy nhấn micro và đọc to rõ ràng hơn nhé!',
      gradeLevel: 'poor',
    };
  }

  const distance = levenshteinDistance(normTarget, normSpoken);
  const maxLength = Math.max(normTarget.length, normSpoken.length);
  const rawSimilarity = maxLength > 0 ? (maxLength - distance) / maxLength : 0;
  const accuracy = Math.max(0, Math.min(100, Math.round(rawSimilarity * 100)));

  const characterDiffs = alignCharacterDiff(target, spoken);
  const wordDiffs = alignWordDiff(target, spoken);

  let feedbackMessage = '';
  let gradeLevel: 'excellent' | 'good' | 'average' | 'poor' = 'poor';

  if (accuracy >= 90) {
    gradeLevel = 'excellent';
    feedbackMessage = '🌟 Xuất sắc! Phát âm cực kỳ chuẩn xác ngữ điệu người bản ngữ.';
  } else if (accuracy >= 75) {
    gradeLevel = 'good';
    feedbackMessage = '👍 Rất tốt! Bạn đã phát âm gần như hoàn hảo, chú ý thêm đuôi âm kết thúc (Ending sounds).';
  } else if (accuracy >= 55) {
    gradeLevel = 'average';
    feedbackMessage = '⚠️ Tương đối ổn. Một số âm tiết bị nuốt hoặc nhầm lẫn, hãy xem các ký tự bôi đỏ để sửa lại.';
  } else {
    gradeLevel = 'poor';
    feedbackMessage = '❌ Chưa nhận diện chính xác. Hãy bấm biểu tượng Loa để nghe lại mẫu và đọc lại thật rõ.';
  }

  return {
    accuracy,
    targetText: target,
    spokenText: spoken,
    characterDiffs,
    wordDiffs,
    feedbackMessage,
    gradeLevel,
  };
}
