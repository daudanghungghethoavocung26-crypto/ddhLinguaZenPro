import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  X,
  Award,
} from 'lucide-react';
import { LanguageCode } from '../../types/index.ts';
import { scorePronunciation, PronunciationScoreResult } from '../../utils/speechScorer.ts';
import { speakText } from '../../utils/speech.ts';
import { playChime } from '../../utils/notifications.ts';

interface PronunciationTrainerProps {
  targetWord: string;
  phonetic?: string;
  language?: LanguageCode;
  onBonusXp?: (xp: number) => void;
  className?: string;
}

const SPEECH_LANG_MAP: Record<LanguageCode, string> = {
  en: 'en-US',
  ja: 'ja-JP',
  zh: 'zh-CN',
  ko: 'ko-KR',
  de: 'de-DE',
  es: 'es-ES',
};

export const PronunciationTrainer: React.FC<PronunciationTrainerProps> = ({
  targetWord,
  phonetic,
  language = 'en',
  onBonusXp,
  className = '',
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [evalResult, setEvalResult] = useState<PronunciationScoreResult | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [xpAwarded, setXpAwarded] = useState(false);

  const recognitionRef = useRef<any>(null);

  // Dọn dẹp nhận diện giọng nói khi chuyển thẻ mới
  useEffect(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (_) {}
    }
    setIsRecording(false);
    setInterimText('');
    setEvalResult(null);
    setIsExpanded(false);
    setErrorMessage(null);
    setXpAwarded(false);
  }, [targetWord]);

  const handleToggleListening = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }

    if (isRecording) {
      stopRecording();
      return;
    }

    startRecording();
  };

  const startRecording = () => {
    setErrorMessage(null);
    setInterimText('');
    setEvalResult(null);

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMessage(
        'Trình duyệt này chưa tích hợp Web Speech Recognition. Khuyên dùng Google Chrome hoặc Safari trên iOS/macOS.'
      );
      setIsExpanded(true);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = SPEECH_LANG_MAP[language] || 'en-US';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      recognition.onstart = () => {
        setIsRecording(true);
        setIsExpanded(true);
      };

      recognition.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          currentTranscript += event.results[i][0].transcript;
        }
        setInterimText(currentTranscript);

        // Khi có kết quả dứt điểm (final)
        if (event.results[0] && event.results[0].isFinal) {
          const finalSpoken = event.results[0][0].transcript;
          evaluateSpeech(finalSpoken);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Web Speech Error:', event.error);
        if (event.error === 'no-speech') {
          setErrorMessage('Chưa phát hiện được giọng nói. Hãy nhấn micro và đọc to hơn nhé!');
        } else if (event.error === 'not-allowed') {
          setErrorMessage('Quyền truy cập Microphone bị từ chối. Vui lòng cho phép quyền Micro trong trình duyệt.');
        } else {
          setErrorMessage(`Lỗi thu âm: ${event.error}`);
        }
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
        // Nếu đã có interimText nhưng chưa có kết quả đánh giá (do pause)
        if (interimText && !evalResult) {
          evaluateSpeech(interimText);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err: any) {
      console.error('Không thể bắt đầu thu âm Web Speech:', err);
      setErrorMessage('Không thể mở Microphone. Vui lòng kiểm tra quyền thiết bị.');
      setIsRecording(false);
      setIsExpanded(true);
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (_) {}
    }
    setIsRecording(false);
    if (interimText) {
      evaluateSpeech(interimText);
    }
  };

  const evaluateSpeech = (spoken: string) => {
    const cleanSpoken = spoken.trim();
    if (!cleanSpoken) return;

    const result = scorePronunciation(targetWord, cleanSpoken);
    setEvalResult(result);
    setIsExpanded(true);

    if (result.accuracy >= 80) {
      playChime('success');
      if (!xpAwarded && onBonusXp) {
        onBonusXp(5);
        setXpAwarded(true);
      }
    } else {
      playChime('click');
    }
  };

  const handleListenSample = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    speakText(targetWord, language);
  };

  return (
    <div className={`relative ${className}`} onClick={(e) => e.stopPropagation()}>
      {/* Nút bấm Microphone thu nhỏ trên thẻ Flashcard */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleToggleListening}
          className={`flex items-center gap-1.5 rounded-2xl px-3 py-2 text-xs font-bold transition cursor-pointer shadow-sm border ${
            isRecording
              ? 'bg-[#FF7A90]/25 text-[#FF7A90] border-[#FF7A90] animate-pulse ring-2 ring-[#FF7A90]/40'
              : evalResult
              ? evalResult.accuracy >= 80
                ? 'bg-[#21C995]/15 text-[#21C995] border-[#21C995]/40 hover:bg-[#21C995]/25'
                : 'bg-[#FFC857]/15 text-[#FFC857] border-[#FFC857]/40 hover:bg-[#FFC857]/25'
              : 'bg-[#FF7A90]/10 hover:bg-[#FF7A90]/20 text-[#FF7A90] border-[#FF7A90]/30'
          }`}
          title={isRecording ? 'Đang thu âm... Bấm để dừng' : 'Luyện phát âm & Chấm điểm Web Speech (0đ)'}
        >
          {isRecording ? (
            <>
              <div className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF7A90] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#FF7A90]"></span>
              </div>
              <span className="font-bold">Đang lắng nghe...</span>
            </>
          ) : evalResult ? (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              <span>Điểm: {evalResult.accuracy}%</span>
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" />
              <span className="hidden sm:inline">Luyện đọc từ này</span>
            </>
          )}
        </button>
      </div>

      {/* Bảng chấm điểm & Bôi đỏ/xanh chi tiết (Visual Diff Feedback Panel) */}
      {isExpanded && (
        <div className="mt-3 w-full rounded-2xl border border-[#1E2C52] bg-[#0B1020]/95 p-4 text-left shadow-2xl backdrop-blur-md space-y-3 animate-fadeIn text-xs">
          {/* Header kết quả */}
          <div className="flex items-center justify-between border-b border-[#1E2C52] pb-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#8057F5]/20 text-sm">
                🎯
              </span>
              <div>
                <span className="font-bold text-[#F7F8FF] block">
                  Đánh Giá Ngữ Âm Web Speech
                </span>
                <span className="text-[10px] text-[#AAB6CC]">
                  So khớp thuật toán Levenshtein & chuẩn hóa âm vị
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className="rounded-lg p-1 text-[#7483A3] hover:text-[#F7F8FF] hover:bg-[#121B33] transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Trạng thái đang thu âm trực tiếp */}
          {isRecording && (
            <div className="rounded-xl bg-[#121B33] p-3 border border-[#FF7A90]/30 space-y-2 text-center">
              <div className="flex items-center justify-center gap-2 text-[#FF7A90] font-semibold text-xs">
                <span className="flex h-2 w-2 rounded-full bg-[#FF7A90] animate-ping" />
                <span>Hãy đọc to rõ ràng: "{targetWord}"</span>
              </div>
              <p className="text-sm font-mono text-[#F7F8FF] italic min-h-[24px]">
                {interimText ? `"${interimText}"` : 'Đang lắng nghe âm thanh...'}
              </p>
              <button
                type="button"
                onClick={stopRecording}
                className="rounded-lg bg-[#FF7A90] px-3.5 py-1 text-[11px] font-bold text-[#0B1020] hover:opacity-90 transition cursor-pointer"
              >
                Hoàn tất đọc
              </button>
            </div>
          )}

          {/* Lỗi nếu có */}
          {errorMessage && (
            <div className="rounded-xl bg-[#FF7A90]/10 border border-[#FF7A90]/30 p-2.5 text-[#FF7A90] text-[11px] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* KẾT QUẢ ĐÁNH GIÁ & BÔI XANH / BÔI ĐỎ */}
          {evalResult && (
            <div className="space-y-3">
              {/* Score Header Badge */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#121B33] border border-[#1E2C52]">
                <div className="flex items-center gap-2">
                  <span
                    className={`font-mono font-black text-lg ${
                      evalResult.accuracy >= 85
                        ? 'text-[#21C995]'
                        : evalResult.accuracy >= 65
                        ? 'text-[#FFC857]'
                        : 'text-[#FF7A90]'
                    }`}
                  >
                    {evalResult.accuracy}%
                  </span>
                  <span className="text-[11px] font-semibold text-[#AAB6CC]">
                    {evalResult.accuracy >= 85
                      ? 'Rất chuẩn'
                      : evalResult.accuracy >= 65
                      ? 'Khá tốt'
                      : 'Cần luyện thêm'}
                  </span>
                </div>

                {evalResult.accuracy >= 80 && (
                  <span className="flex items-center gap-1 rounded-md bg-[#21C995]/20 border border-[#21C995]/40 px-2 py-0.5 text-[10px] font-bold text-[#21C995]">
                    <Award className="w-3 h-3" />
                    <span>+5 XP Phát âm</span>
                  </span>
                )}
              </div>

              {/* BẢNG BÔI MÀU KÝ TỰ (CHARACTER-LEVEL VISUAL DIFF) */}
              <div className="rounded-xl bg-[#121B33] border border-[#1E2C52] p-3 space-y-2">
                <span className="text-[10px] text-[#AAB6CC] uppercase font-bold tracking-wider block">
                  So khớp từng ký tự (Xanh = Đúng / Đỏ = Lệch âm):
                </span>

                <div className="flex flex-wrap items-center gap-1 font-mono text-xl sm:text-2xl font-black py-1 tracking-wider">
                  {evalResult.characterDiffs.map((diff, idx) => (
                    <span
                      key={idx}
                      className={`px-1 rounded-md transition-colors ${
                        diff.status === 'correct'
                          ? 'bg-[#21C995]/20 text-[#21C995] border border-[#21C995]/40'
                          : 'bg-[#FF7A90]/25 text-[#FF7A90] border border-[#FF7A90]/50 underline decoration-wavy'
                      }`}
                      title={diff.status === 'correct' ? 'Âm đọc đúng' : 'Âm chưa chuẩn hoặc bị thiếu'}
                    >
                      {diff.char}
                    </span>
                  ))}
                </div>

                {phonetic && (
                  <span className="text-[11px] font-mono text-[#38D9F2] block pt-1">
                    Phiên âm IPA chuẩn: {phonetic}
                  </span>
                )}
              </div>

              {/* Văn bản máy nhận diện được */}
              <div className="rounded-xl bg-[#0B1020] border border-[#1E2C52] p-2.5 text-[11px] space-y-1">
                <span className="text-[#7483A3] block">Máy ghi nhận bạn vừa đọc:</span>
                <span className="font-mono text-[#F7F8FF] font-bold text-xs block">
                  "{evalResult.spokenText}"
                </span>
              </div>

              {/* Lời khuyên sư phạm */}
              <div className="text-[11px] text-[#AAB6CC] leading-relaxed italic bg-[#8057F5]/10 border border-[#8057F5]/25 p-2.5 rounded-xl">
                {evalResult.feedbackMessage}
              </div>

              {/* Các nút hành động thao tác lại */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleListenSample}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#121B33] hover:bg-[#172242] border border-[#38D9F2]/30 px-3 py-2 text-xs font-bold text-[#38D9F2] transition cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Nghe lại phát âm mẫu</span>
                </button>

                <button
                  type="button"
                  onClick={startRecording}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF7A90] to-[#FFC857] hover:opacity-90 px-3 py-2 text-xs font-bold text-[#0B1020] transition cursor-pointer shadow-md"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Đọc thử lại</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
