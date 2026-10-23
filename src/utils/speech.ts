import { LanguageCode } from '../types/index.ts';

const LANG_VOICE_MAP: Record<LanguageCode, string> = {
  en: 'en-US',
  ja: 'ja-JP',
  zh: 'zh-CN',
  ko: 'ko-KR',
  de: 'de-DE',
  es: 'es-ES',
};

// Mã ngôn ngữ ngắn cho Google Translate TTS
const GOOGLE_TTS_LANG_MAP: Record<LanguageCode, string> = {
  en: 'en',
  ja: 'ja',
  zh: 'zh-CN',
  ko: 'ko',
  de: 'de',
  es: 'es',
};

// Biến lưu trữ đối tượng âm thanh đang phát để dừng nếu người dùng bấm từ mới liên tục
let currentAudio: HTMLAudioElement | null = null;

/**
 * Phát âm bằng window.speechSynthesis của trình duyệt
 * (Phương án DỰ PHÒNG khi Offline hoặc không tải được link Google)
 */
function speakViaSpeechSynthesis(
  text: string,
  lang: LanguageCode = 'en',
  rate = 0.9
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      console.warn('SpeechSynthesis không được hỗ trợ trên thiết bị này.');
      resolve();
      return;
    }

    try {
      window.speechSynthesis.cancel(); // Dừng câu trước đó nếu đang đọc

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = LANG_VOICE_MAP[lang] || 'en-US';
      utterance.rate = rate;

      // Ưu tiên chọn giọng đọc tự nhiên (Natural/Google/Premium)
      const voices = window.speechSynthesis.getVoices();
      const targetPrefix = utterance.lang.slice(0, 2);
      const matchedVoice =
        voices.find(
          (v) =>
            v.lang.startsWith(targetPrefix) &&
            (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Premium'))
        ) || voices.find((v) => v.lang.startsWith(targetPrefix));

      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('speechSynthesis execution error:', e);
      resolve();
    }
  });
}

/**
 * Phát âm từ vựng / câu ví dụ:
 * 1. MẶC ĐỊNH: Dùng Google Translate TTS (`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl={lang}&q={word}`)
 *    giúp ngữ điệu bản ngữ tự nhiên, không bị máy móc.
 * 2. DỰ PHÒNG (Fallback): Khi offline hoặc link trên không tải được, tự động chuyển về window.speechSynthesis.
 */
export function speakText(
  text: string,
  lang: LanguageCode = 'en',
  rate = 0.9
): Promise<void> {
  const cleanText = text.trim();
  if (!cleanText) return Promise.resolve();

  // Dừng âm thanh đang phát trước đó nếu người dùng click liên tục
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch (_) {}
    currentAudio = null;
  }

  // Dừng speechSynthesis nếu đang phát dở
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {}
  }

  // 1. KIỂM TRA TRẠNG THÁI OFFLINE: Nếu thiết bị mất mạng, dùng ngay SpeechSynthesis
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return speakViaSpeechSynthesis(cleanText, lang, rate);
  }

  return new Promise((resolve) => {
    const tl = GOOGLE_TTS_LANG_MAP[lang] || 'en';
    const encoded = encodeURIComponent(cleanText);

    // Link Proxy TTS Google Translate
    // Proxy nội bộ: /api/tts?tl={lang}&q={word} (tránh CORS & Cache 24h)
    // Link trực tiếp: https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl={lang}&q={word}
    const proxyUrl = `/api/tts?tl=${tl}&q=${encoded}`;
    const directGoogleUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encoded}`;

    let isDone = false;

    const finish = () => {
      if (!isDone) {
        isDone = true;
        currentAudio = null;
        resolve();
      }
    };

    // Hàm chuyển về SpeechSynthesis dự phòng
    const fallbackToSpeechSynthesis = () => {
      if (!isDone) {
        isDone = true;
        currentAudio = null;
        speakViaSpeechSynthesis(cleanText, lang, rate).then(resolve);
      }
    };

    try {
      // Ưu tiên nạp qua Proxy TTS Google Translate
      const audio = new Audio(proxyUrl);
      currentAudio = audio;

      // Timeout dự phòng: nếu sau 3.5 giây mạng đơ hoặc quá trễ -> tự động dùng SpeechSynthesis
      const timeoutId = setTimeout(() => {
        if (!isDone && audio.readyState < 2) {
          console.warn('Google TTS timeout -> Chuyển về SpeechSynthesis dự phòng.');
          audio.pause();
          fallbackToSpeechSynthesis();
        }
      }, 3500);

      audio.onended = () => {
        clearTimeout(timeoutId);
        finish();
      };

      audio.onerror = () => {
        clearTimeout(timeoutId);
        // Nếu proxy có lỗi mạng, thử kết nối link trực tiếp Google Translate
        const directAudio = new Audio(directGoogleUrl);
        currentAudio = directAudio;

        directAudio.onended = () => finish();
        directAudio.onerror = () => {
          console.warn('Link Google TTS không tải được (Offline) -> Chuyển sang window.speechSynthesis');
          fallbackToSpeechSynthesis();
        };

        directAudio.play().catch(() => {
          fallbackToSpeechSynthesis();
        });
      };

      audio.play().catch((err) => {
        clearTimeout(timeoutId);
        console.warn('Không thể phát Audio Google TTS -> Chuyển sang window.speechSynthesis:', err);
        fallbackToSpeechSynthesis();
      });
    } catch (err) {
      console.warn('Khởi tạo Audio thất bại -> Chuyển sang window.speechSynthesis:', err);
      fallbackToSpeechSynthesis();
    }
  });
}
