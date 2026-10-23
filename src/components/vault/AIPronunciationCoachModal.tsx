import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  Sparkles,
  X,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { Flashcard } from '../../types/index.ts';
import { speakText } from '../../utils/speech.ts';
import { scorePronunciation } from '../../utils/speechScorer.ts';

interface AIPronunciationCoachModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCard?: Flashcard | null;
}

export const AIPronunciationCoachModal: React.FC<AIPronunciationCoachModalProps> = ({
  isOpen,
  onClose,
  initialCard,
}) => {
  const { selectedLanguage, flashcards } = useApp();

  const [targetText, setTargetText] = useState('');
  const [selectedPracticeMode, setSelectedPracticeMode] = useState<'word' | 'sentence'>('word');
  const [isRecording, setIsRecording] = useState(false);
  const [spokenTranscript, setSpokenTranscript] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Analysis Result
  const [coachResult, setCoachResult] = useState<{
    accuracyScore: number;
    overallFeedback: string;
    wordsFeedback: Array<{
      word: string;
      spokenWord?: string;
      status: 'correct' | 'near' | 'incorrect';
      phonetic: string;
      tip: string;
    }>;
    mouthGuide: {
      tonguePosition: string;
      lipShape: string;
      breathAndVocal: string;
      stressNote: string;
    };
  } | null>(null);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (initialCard) {
      if (selectedPracticeMode === 'word') {
        setTargetText(initialCard.targetWord);
      } else {
        setTargetText(initialCard.exampleSentence || initialCard.targetWord);
      }
    } else {
      const defaultCard = flashcards.find((c) => c.language === selectedLanguage);
      if (defaultCard) {
        setTargetText(defaultCard.targetWord);
      } else {
        setTargetText('Sustainable development');
      }
    }
    setSpokenTranscript('');
    setCoachResult(null);
  }, [initialCard, selectedPracticeMode, selectedLanguage, isOpen]);

  if (!isOpen) return null;

  // Language mapping for Web Speech API
  const speechLangMap: Record<string, string> = {
    en: 'en-US',
    ja: 'ja-JP',
    zh: 'zh-CN',
    ko: 'ko-KR',
    de: 'de-DE',
    es: 'es-ES',
  };

  const startListening = () => {
    setErrorMsg(null);
    setSpokenTranscript('');
    setCoachResult(null);

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMsg(
        'Trình duyệt của bạn chưa hỗ trợ nhận diện giọng nói trực tiếp. Bạn có thể gõ những gì bạn vừa nói vào ô phiên âm bên dưới để AI chấm điểm!'
      );
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = speechLangMap[selectedLanguage] || 'en-US';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsRecording(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join('');
        setSpokenTranscript(transcript);
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        if (event.error !== 'no-speech') {
          setErrorMsg(`Lỗi nhận diện âm thanh: ${event.error}`);
        }
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (e: any) {
      console.error('Failed to start speech recognition:', e);
      setErrorMsg('Không thể mở microphone. Vui lòng cấp quyền truy cập micro trong cài đặt trình duyệt.');
      setIsRecording(false);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleAnalyze = async () => {
    if (!targetText.trim()) {
      setErrorMsg('Vui lòng chọn hoặc nhập câu/từ cần luyện phát âm.');
      return;
    }
    if (!spokenTranscript.trim()) {
      setErrorMsg('Vui lòng bấm micro và nói ít nhất một lần để AI ghi nhận âm giọng.');
      return;
    }

    setErrorMsg(null);
    setIsAnalyzing(true);

    try {
      const res = await fetch('/api/pronunciation-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetText,
          spokenTranscript,
          language: selectedLanguage,
        }),
      });

      if (!res.ok) {
        throw new Error('Máy chủ phản hồi lỗi khi chấm phát âm');
      }

      const data = await res.json();
      setCoachResult(data);
    } catch (err: any) {
      console.warn('Pronunciation server endpoint fallback to client Levenshtein engine:', err);
      // Thuật toán chấm điểm Levenshtein thuần 0đ tại máy khách
      const clientEval = scorePronunciation(targetText, spokenTranscript);
      setCoachResult({
        accuracyScore: clientEval.accuracy,
        overallFeedback: clientEval.feedbackMessage,
        wordsFeedback: clientEval.wordDiffs.map((w) => ({
          word: w.word,
          spokenWord: w.spoken || '',
          status: w.status === 'correct' ? 'correct' : w.status === 'near' ? 'near' : 'incorrect',
          phonetic: '',
          tip: w.status === 'correct' ? 'Phát âm chuẩn xác' : 'Cần chú ý thêm phụ âm cuối và trọng âm từ',
        })),
        mouthGuide: {
          tonguePosition: 'Đặt đầu lưỡi chạm nhẹ chân răng trên, thả lỏng vòm họng',
          lipShape: 'Mở rộng khẩu hình tự nhiên theo nguyên âm chính',
          breathAndVocal: 'Đẩy luồng hơi đều từ cơ hoành, rung thanh quản rõ ràng',
          stressNote: 'Nhấn mạnh vào âm tiết mang trọng âm chính',
        },
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl text-slate-100 space-y-5 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-rose-950">
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Huấn luyện viên Khẩu hình & Chấm Phát âm AI
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 uppercase font-mono font-bold">
                  Phonetic Coach
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Chấm điểm phát âm chi tiết từng từ, chỉ ra lỗi nuốt âm và hướng dẫn vị trí đặt lưỡi/khẩu hình môi
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold">
            <button
              onClick={() => setSelectedPracticeMode('word')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                selectedPracticeMode === 'word'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Luyện phát âm Từ vựng
            </button>
            <button
              onClick={() => setSelectedPracticeMode('sentence')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                selectedPracticeMode === 'sentence'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Luyện phát âm Câu ví dụ
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() => speakText(targetText, selectedLanguage, 1)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
              title="Nghe mẫu tốc độ thường"
            >
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Nghe chuẩn</span>
            </button>
            <button
              onClick={() => speakText(targetText, selectedLanguage, 0.7)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer text-[11px]"
              title="Nghe chậm để nghe rõ khẩu hình"
            >
              <span>0.7x Chậm</span>
            </button>
          </div>
        </div>

        {/* Target Phrase Box */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 space-y-2">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Nội dung đang luyện phát âm:
          </span>
          <textarea
            rows={2}
            value={targetText}
            onChange={(e) => setTargetText(e.target.value)}
            className="w-full bg-transparent text-base sm:text-lg font-bold text-white focus:outline-none resize-none leading-relaxed"
          />
        </div>

        {/* Microphone Speaking Action */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5 flex flex-col items-center justify-center text-center space-y-3">
          <div className="relative">
            {isRecording && (
              <span className="absolute -inset-2 rounded-full bg-rose-500/20 animate-ping" />
            )}
            <button
              onClick={isRecording ? stopListening : startListening}
              className={`relative w-16 h-16 rounded-full flex items-center justify-center transition shadow-xl cursor-pointer ${
                isRecording
                  ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse shadow-rose-950'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950'
              }`}
            >
              {isRecording ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
            </button>
          </div>

          <div>
            <span className="text-xs font-bold text-white block">
              {isRecording ? 'Đang lắng nghe âm giọng của bạn...' : 'Bấm micro để bắt đầu nói'}
            </span>
            <span className="text-[11px] text-slate-400 mt-0.5 block">
              {isRecording
                ? 'Hãy phát âm rõ ràng, tự nhiên. Bấm lại nút để dừng thu âm.'
                : 'Nói to, rõ ràng theo câu mẫu phía trên để AI đối chiếu ngữ âm.'}
            </span>
          </div>

          {/* User Spoken Transcript Display */}
          <div className="w-full max-w-lg rounded-xl border border-slate-800 bg-slate-900/90 p-3 text-xs space-y-1 text-left">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">
              Âm giọng máy tính nhận diện được:
            </span>
            {spokenTranscript ? (
              <p className="text-sm font-medium text-emerald-300 font-sans">
                "{spokenTranscript}"
              </p>
            ) : (
              <p className="text-xs text-slate-500 italic">
                Chưa có tín hiệu giọng nói. Bạn hãy bấm micro ở trên hoặc nhập câu bạn vừa đọc.
              </p>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Analyze Button */}
        {!coachResult && (
          <div className="flex items-center justify-between pt-1 border-t border-slate-800">
            <span className="text-xs text-slate-400">
              AI sẽ phân tích đối chiếu với bảng phiên âm quốc tế IPA và gợi ý khẩu hình miệng.
            </span>
            <button
              disabled={isAnalyzing || !spokenTranscript.trim()}
              onClick={handleAnalyze}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 disabled:opacity-40 text-xs font-bold text-white shadow-lg shadow-rose-950 transition cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>AI đang chấm điểm khẩu hình...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Chấm điểm & Phân tích ngay</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Coach Result View */}
        {coachResult && (
          <div className="space-y-4 animate-fadeIn">
            {/* Score Banner */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center font-mono font-extrabold text-xl border ${
                    coachResult.accuracyScore >= 80
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      : coachResult.accuracyScore >= 60
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                      : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                  }`}
                >
                  {coachResult.accuracyScore}%
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {coachResult.accuracyScore >= 80
                      ? 'Phát âm rất tốt & Tự nhiên!'
                      : coachResult.accuracyScore >= 60
                      ? 'Khá tốt - Cần chú ý thêm một số âm tiết'
                      : 'Cần luyện thêm vị trí đặt lưỡi & âm đuôi'}
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                    {coachResult.overallFeedback}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setCoachResult(null);
                  setSpokenTranscript('');
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-1.5 transition cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Thử lại lần nữa</span>
              </button>
            </div>

            {/* Word by word breakdown */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                Chi tiết từng từ & Lỗi phát âm:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {coachResult.wordsFeedback.map((wf, idx) => {
                  const statusColors = {
                    correct: 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300',
                    near: 'border-amber-500/30 bg-amber-950/20 text-amber-300',
                    incorrect: 'border-rose-500/30 bg-rose-950/20 text-rose-300',
                  };

                  const badgeLabels = {
                    correct: 'Chuẩn xác',
                    near: 'Gần đúng',
                    incorrect: 'Cần sửa',
                  };

                  return (
                    <div
                      key={idx}
                      className={`rounded-2xl border p-3 space-y-1.5 ${statusColors[wf.status] || statusColors.correct}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-white">{wf.word}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-bold bg-slate-900/60">
                          {badgeLabels[wf.status]}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-cyan-300">{wf.phonetic}</div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">{wf.tip}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* AI Mouth & Phonetic Guide */}
            {coachResult.mouthGuide && (
              <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-4 space-y-2.5">
                <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  Hướng dẫn Khẩu hình & Luồng hơi AI chi tiết
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-slate-900/90 p-2.5 border border-slate-800 space-y-0.5">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">
                      Vị trí đặt lưỡi (Tongue Position):
                    </span>
                    <p className="text-slate-200">{coachResult.mouthGuide.tonguePosition}</p>
                  </div>
                  <div className="rounded-xl bg-slate-900/90 p-2.5 border border-slate-800 space-y-0.5">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">
                      Độ mở môi (Lip Shape):
                    </span>
                    <p className="text-slate-200">{coachResult.mouthGuide.lipShape}</p>
                  </div>
                  <div className="rounded-xl bg-slate-900/90 p-2.5 border border-slate-800 space-y-0.5">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">
                      Luồng hơi & Dây thanh (Breath & Vocal):
                    </span>
                    <p className="text-slate-200">{coachResult.mouthGuide.breathAndVocal}</p>
                  </div>
                  <div className="rounded-xl bg-slate-900/90 p-2.5 border border-slate-800 space-y-0.5">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">
                      Trọng âm & Ngữ điệu (Stress & Rhythm):
                    </span>
                    <p className="text-slate-200">{coachResult.mouthGuide.stressNote}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
