import React, { useState, useEffect, useRef } from 'react';
import {
  Lightbulb,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Volume2,
  ArrowRight,
  Zap,
  Star,
  Check,
  Eye,
} from 'lucide-react';
import { Flashcard, SRSGrade } from '../../types/index.ts';
import { speakText } from '../../utils/speech.ts';
import { playChime } from '../../utils/notifications.ts';

interface TypingModeCardProps {
  card: Flashcard;
  onGradeSubmit: (grade: SRSGrade, stats: { mistakes: number; hintsUsed: number }) => void;
  onSpeak?: (text: string) => void;
  cardIndex: number;
  totalCards: number;
}

export const TypingModeCard: React.FC<TypingModeCardProps> = ({
  card,
  onGradeSubmit,
  onSpeak,
  cardIndex,
  totalCards,
}) => {
  const targetWord = card.targetWord.trim();
  const targetChars = targetWord.split('');

  const [inputVal, setInputVal] = useState('');
  const [mistakesCount, setMistakesCount] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [revealedLettersCount, setRevealedLettersCount] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [calculatedGrade, setCalculatedGrade] = useState<SRSGrade | null>(null);
  const [hasShaken, setHasShaken] = useState(false);
  const [showFullAnswer, setShowFullAnswer] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  // Focus ô nhập liệu ngay khi nạp thẻ mới
  useEffect(() => {
    setInputVal('');
    setMistakesCount(0);
    setHintsUsed(0);
    setRevealedLettersCount(0);
    setIsCompleted(false);
    setCalculatedGrade(null);
    setShowFullAnswer(false);

    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
    return () => clearTimeout(timer);
  }, [card.id]);

  // Hỗ trợ phím Enter để chuyển thẻ ngay khi đã hoàn thành
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && isCompleted && calculatedGrade) {
        e.preventDefault();
        onGradeSubmit(calculatedGrade, {
          mistakes: mistakesCount,
          hintsUsed,
        });
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isCompleted, calculatedGrade, mistakesCount, hintsUsed, onGradeSubmit]);

  // Xử lý so khớp ký tự thời gian thực (Real-time Character Validation)
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isCompleted) return;

    const value = e.target.value;
    const previousLength = inputVal.length;

    // Nếu người dùng đang gõ thêm ký tự mới (không phải nhấn Backspace)
    if (value.length > previousLength) {
      const lastTypedIndex = value.length - 1;
      const expectedChar = targetChars[lastTypedIndex];
      const typedChar = value[lastTypedIndex];

      // So khớp không phân biệt hoa thường
      if (expectedChar && typedChar.toLowerCase() !== expectedChar.toLowerCase()) {
        // Gõ sai ký tự -> Tăng bộ đếm lỗi & rung lắc giao diện
        setMistakesCount((prev) => prev + 1);
        setHasShaken(true);
        playChime('click');
        setTimeout(() => setHasShaken(false), 500);
      }
    }

    setInputVal(value);

    // Kiểm tra xem đã gõ đủ và đúng hoàn toàn từ chưa
    if (value.trim().toLowerCase() === targetWord.toLowerCase()) {
      handleCompleteWord(value, mistakesCount, hintsUsed);
    }
  };

  // Tính toán điểm số SM-2 tự động theo chuẩn sư phạm
  const handleCompleteWord = (
    finalVal: string,
    currentMistakes: number,
    currentHints: number
  ) => {
    setIsCompleted(true);

    let grade: SRSGrade = 3;
    if (currentMistakes === 0 && currentHints === 0) {
      // 5 sao / Easy: Gõ chuẩn 100% lần đầu không gợi ý
      grade = 4;
      playChime('complete');
    } else if (currentMistakes <= 2 && currentHints === 0) {
      // 4 sao / Good: Có sửa lỗi nhẹ (1-2 lỗi)
      grade = 3;
      playChime('success');
    } else if (currentMistakes <= 4 || currentHints === 1) {
      // 2 sao / Hard: Sai nhiều hoặc cần 1 gợi ý
      grade = 2;
      playChime('click');
    } else {
      // 1 sao / Again: Sai quá 4 lần hoặc dùng nhiều gợi ý
      grade = 1;
      playChime('click');
    }

    setCalculatedGrade(grade);
  };

  // Bấm nút gợi ý: Mở khóa thêm 1 ký tự kế tiếp
  const handleUseHint = () => {
    if (isCompleted || revealedLettersCount >= targetWord.length) return;

    const nextCount = revealedLettersCount + 1;
    setRevealedLettersCount(nextCount);
    setHintsUsed((prev) => prev + 1);

    // Cập nhật giá trị ô input với các ký tự đã được gợi ý
    const hintText = targetWord.substring(0, nextCount);
    setInputVal(hintText);
    inputRef.current?.focus();
    playChime('flip');

    if (hintText.toLowerCase() === targetWord.toLowerCase()) {
      handleCompleteWord(hintText, mistakesCount + 2, hintsUsed + 1);
    }
  };

  // Xem toàn bộ đáp án (Chấp nhận tính 1 sao Again)
  const handleGiveUpShowAnswer = () => {
    setShowFullAnswer(true);
    setInputVal(targetWord);
    setMistakesCount((prev) => prev + 5);
    setHintsUsed((prev) => prev + 2);
    handleCompleteWord(targetWord, mistakesCount + 5, hintsUsed + 2);
  };

  // Nộp kết quả và chuyển thẻ kế tiếp
  const handleProceedNext = () => {
    if (!calculatedGrade) return;
    onGradeSubmit(calculatedGrade, {
      mistakes: mistakesCount,
      hintsUsed,
    });
  };

  const handleAudioSample = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (onSpeak) {
      onSpeak(targetWord);
    } else {
      speakText(targetWord, card.language);
    }
  };

  // Masked sentence: Ẩn từ vựng trong câu ví dụ thành [ _____ ]
  const maskedExample = card.exampleSentence
    ? card.exampleSentence.replace(new RegExp(targetWord, 'gi'), '_____')
    : '';

  return (
    <div className="relative rounded-3xl border border-[#1E2C52] bg-gradient-to-b from-[#121B33] via-[#121B33] to-[#0B1020] p-6 sm:p-8 shadow-2xl space-y-6">
      {/* Top Bar: Badges, Card Index & Mistake Tracker */}
      <div className="flex items-center justify-between gap-2 border-b border-[#1E2C52] pb-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-[#0B1020] border border-[#1E2C52] px-3 py-1 font-mono font-bold text-[#AAB6CC] uppercase tracking-wider">
            {card.partOfSpeech}
          </span>
          <span className="rounded-xl bg-[#8057F5]/20 border border-[#8057F5]/40 px-2.5 py-1 font-mono font-bold text-[#8057F5]">
            {card.level}
          </span>
          {card.isMandatory && (
            <span className="flex items-center gap-1 rounded-xl bg-[#FFC857]/15 border border-[#FFC857]/30 px-2 py-0.5 text-[10px] font-bold text-[#FFC857]">
              <Star className="w-3 h-3 fill-[#FFC857]" />
              <span>Bắt buộc</span>
            </span>
          )}
        </div>

        {/* Mistake Counter */}
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-mono text-[#AAB6CC]">
            Lỗi gõ phím:{' '}
            <strong
              className={
                mistakesCount === 0
                  ? 'text-[#21C995]'
                  : mistakesCount <= 2
                  ? 'text-[#FFC857]'
                  : 'text-[#FF7A90]'
              }
            >
              {mistakesCount}
            </strong>
          </span>

          <button
            type="button"
            onClick={handleAudioSample}
            className="rounded-xl bg-[#38D9F2]/10 hover:bg-[#38D9F2]/20 border border-[#38D9F2]/30 p-2 text-[#38D9F2] transition cursor-pointer"
            title="Nghe phát âm (Có thể làm giảm tính thử thách)"
          >
            <Volume2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Primary Clue: Meaning in Vietnamese & Nuance */}
      <div className="text-center space-y-2">
        <span className="text-[11px] font-mono uppercase tracking-widest text-[#38D9F2] font-semibold">
          Nghĩa Tiếng Việt & Ngữ Cảnh:
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-[#F7F8FF] tracking-tight">
          {card.meaningVi}
        </h2>
        {card.nuanceNote && (
          <p className="text-xs text-[#AAB6CC] italic max-w-lg mx-auto leading-relaxed">
            "{card.nuanceNote}"
          </p>
        )}
      </div>

      {/* Cloze Sentence Context Clue */}
      {maskedExample && (
        <div className="rounded-2xl bg-[#0B1020]/90 border border-[#1E2C52] p-4 text-center space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#7483A3] block">
            Ngữ cảnh trong câu:
          </span>
          <p className="text-sm sm:text-base font-medium text-slate-200 leading-relaxed font-sans">
            "{maskedExample}"
          </p>
          {card.exampleTranslation && (
            <p className="text-xs text-[#7483A3] pt-1">
              ({card.exampleTranslation})
            </p>
          )}
        </div>
      )}

      {/* INTERACTIVE LETTER BOXES & REAL-TIME CHARACTER VALIDATION */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-[#AAB6CC] flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-[#FFC857]" />
            <span>Gõ đúng từng chữ cái ({targetWord.length} ký tự):</span>
          </span>
          <span className="text-[11px] font-mono text-[#7483A3]">
            {inputVal.length} / {targetWord.length}
          </span>
        </div>

        {/* Ô hiển thị từng ký tự (Letter Slots) */}
        <div
          className={`flex flex-wrap items-center justify-center gap-1.5 py-2 transition-transform ${
            hasShaken ? 'animate-bounce text-[#FF7A90]' : ''
          }`}
        >
          {targetChars.map((char, index) => {
            const typedChar = inputVal[index];
            const isTyped = typedChar !== undefined;
            const isCorrect = isTyped && typedChar.toLowerCase() === char.toLowerCase();
            const isWrong = isTyped && !isCorrect;

            return (
              <div
                key={index}
                className={`flex h-11 w-9 sm:h-12 sm:w-10 items-center justify-center rounded-xl border text-base sm:text-lg font-black font-mono transition-all duration-150 ${
                  char === ' '
                    ? 'w-4 border-transparent'
                    : isCorrect
                    ? 'bg-[#21C995]/20 text-[#21C995] border-[#21C995]/60 shadow-sm shadow-[#21C995]/20 scale-105'
                    : isWrong
                    ? 'bg-[#FF7A90]/25 text-[#FF7A90] border-[#FF7A90] scale-105 ring-1 ring-[#FF7A90]'
                    : index === inputVal.length
                    ? 'bg-[#121B33] text-transparent border-[#38D9F2] ring-2 ring-[#38D9F2]/40 animate-pulse'
                    : 'bg-[#0B1020] text-[#1E2C52] border-[#1E2C52]'
                }`}
              >
                {char === ' ' ? ' ' : isTyped ? typedChar : '_'}
              </div>
            );
          })}
        </div>

        {/* Hidden or Clean Input Field */}
        <div className="relative max-w-md mx-auto pt-1">
          <input
            ref={inputRef}
            type="text"
            value={inputVal}
            onChange={handleInputChange}
            disabled={isCompleted}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={isCompleted ? 'Đã hoàn thành!' : 'Nhập từ từ bàn phím...'}
            className={`w-full rounded-2xl border px-4 py-3 text-center text-sm font-mono font-bold tracking-wider transition focus:outline-none ${
              isCompleted
                ? 'bg-[#21C995]/15 text-[#21C995] border-[#21C995]/40'
                : 'bg-[#0B1020] text-[#F7F8FF] border-[#1E2C52] focus:border-[#38D9F2] focus:ring-2 focus:ring-[#38D9F2]/25'
            }`}
          />
        </div>
      </div>

      {/* HINT BUTTONS & EMERGENCY ANSWER REVEAL */}
      {!isCompleted ? (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleUseHint}
            disabled={revealedLettersCount >= targetWord.length}
            className="flex items-center gap-1.5 rounded-xl border border-[#FFC857]/40 bg-[#FFC857]/10 hover:bg-[#FFC857]/20 px-3.5 py-2 text-xs font-bold text-[#FFC857] transition cursor-pointer disabled:opacity-50"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>
              Gợi ý ký tự tiếp theo (+1 lỗi)
            </span>
          </button>

          <button
            type="button"
            onClick={handleGiveUpShowAnswer}
            className="flex items-center gap-1.5 rounded-xl border border-[#1E2C52] bg-[#121B33] hover:border-[#FF7A90]/40 px-3.5 py-2 text-xs font-semibold text-[#AAB6CC] hover:text-[#FF7A90] transition cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Hiện đáp án (Tính 1 sao)</span>
          </button>
        </div>
      ) : (
        /* SUCCESS COMPLETION & SM-2 AUTO-GRADING RESULT */
        <div className="rounded-2xl border border-[#21C995]/40 bg-[#21C995]/10 p-5 text-center space-y-4 animate-fadeIn">
          <div className="flex items-center justify-center gap-2 text-[#21C995] font-black text-lg">
            <CheckCircle2 className="w-6 h-6" />
            <span>Chính Xác! Bạn đã nhớ chuẩn từ này</span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-center gap-2">
              <p className="text-xl sm:text-2xl font-black text-white font-sans">
                {targetWord}
              </p>
              <button
                type="button"
                onClick={handleAudioSample}
                className="rounded-xl bg-[#38D9F2]/10 hover:bg-[#38D9F2]/25 border border-[#38D9F2]/30 p-2 text-[#38D9F2] transition cursor-pointer"
                title="Nghe phát âm chuẩn"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
            {card.phonetic && (
              <p className="text-xs font-mono text-[#38D9F2]">{card.phonetic}</p>
            )}
          </div>

          {/* SM-2 Grade Assessment Summary */}
          <div className="max-w-md mx-auto rounded-xl bg-[#0B1020] border border-[#1E2C52] p-3 text-xs flex items-center justify-between">
            <div className="text-left">
              <span className="text-[#AAB6CC] block text-[10px] uppercase font-bold">
                Đánh giá thuật toán SM-2:
              </span>
              <span
                className={`font-bold font-mono text-sm ${
                  calculatedGrade === 4
                    ? 'text-[#21C995]'
                    : calculatedGrade === 3
                    ? 'text-[#38D9F2]'
                    : calculatedGrade === 2
                    ? 'text-[#FFC857]'
                    : 'text-[#FF7A90]'
                }`}
              >
                {calculatedGrade === 4 && '★★★★ 4/4 (Easy - Nhớ tức thì)'}
                {calculatedGrade === 3 && '★★★☆ 3/4 (Good - Thuộc bài)'}
                {calculatedGrade === 2 && '★★☆☆ 2/4 (Hard - Khó nhớ)'}
                {calculatedGrade === 1 && '★☆☆☆ 1/4 (Again - Cần ôn gấp)'}
              </span>
            </div>

            <div className="text-right">
              <span className="text-[#AAB6CC] block text-[10px] uppercase font-bold">
                Thưởng kinh nghiệm:
              </span>
              <span className="font-mono font-black text-[#21C995] text-sm">
                +{calculatedGrade === 4 ? 20 : calculatedGrade === 3 ? 15 : calculatedGrade === 2 ? 10 : 5} XP 🔥
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleProceedNext}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#21C995] to-[#38D9F2] px-8 py-3 text-xs sm:text-sm font-extrabold text-[#0B1020] transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer shadow-lg shadow-[#21C995]/25 mx-auto"
          >
            <span>Tiếp tục thẻ tiếp theo</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
