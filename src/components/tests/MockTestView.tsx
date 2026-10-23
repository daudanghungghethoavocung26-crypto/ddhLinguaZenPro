import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Clock,
  GraduationCap,
  HelpCircle,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { MockTest, MockTestQuestion } from '../../types/index.ts';
import { speakText } from '../../utils/speech.ts';
import { playChime } from '../../utils/notifications.ts';

export const MockTestView: React.FC = () => {
  const { mockTests, selectedLanguage, userProfile, updateUserProfile, updateSkillRadar, recordStudyMinutes } = useApp();

  const [activeTest, setActiveTest] = useState<MockTest | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  const filteredTests = mockTests.filter((t) => t.language === selectedLanguage);

  // Timer countdown
  useEffect(() => {
    if (!activeTest || isSubmitted) return;

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitTest();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeTest, isSubmitted]);

  const handleStartTest = (test: MockTest) => {
    setActiveTest(test);
    setCurrentQuestionIndex(0);
    setAnswers({});
    setIsSubmitted(false);
    setSecondsRemaining(test.timeLimitMinutes * 60);
    playChime('click');
  };

  const handleSelectAnswer = (questionId: string, optionIndex: number) => {
    if (isSubmitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleSubmitTest = () => {
    setIsSubmitted(true);
    playChime('complete');
    recordStudyMinutes(activeTest ? activeTest.timeLimitMinutes : 10);

    // Calculate diagnostic score
    if (!activeTest) return;
    let correctCount = 0;
    const skillCounts: Record<string, { total: number; correct: number }> = {
      grammar: { total: 0, correct: 0 },
      vocabulary: { total: 0, correct: 0 },
      listening: { total: 0, correct: 0 },
      pragmatics: { total: 0, correct: 0 },
    };

    activeTest.questions.forEach((q) => {
      const userAns = answers[q.id];
      const isCorrect = userAns === q.correctAnswerIndex;
      if (isCorrect) correctCount++;

      const skill = q.skill || 'grammar';
      if (!skillCounts[skill]) skillCounts[skill] = { total: 0, correct: 0 };
      skillCounts[skill].total += 1;
      if (isCorrect) skillCounts[skill].correct += 1;
    });

    const percent = Math.round((correctCount / activeTest.questions.length) * 100);

    // Update estimated level
    let estimatedLevel: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' = 'B1';
    if (percent >= 85) estimatedLevel = 'B2';
    else if (percent >= 95) estimatedLevel = 'C1';
    else if (percent >= 60) estimatedLevel = 'B1';
    else estimatedLevel = 'A2';

    updateUserProfile({ currentLevel: estimatedLevel });

    // Update Skill Radar
    updateSkillRadar({
      grammar: Math.round(((skillCounts.grammar?.correct || 0) / Math.max(1, skillCounts.grammar?.total || 1)) * 30),
      vocabulary: Math.round(((skillCounts.vocabulary?.correct || 0) / Math.max(1, skillCounts.vocabulary?.total || 1)) * 30),
      listening: Math.round(((skillCounts.listening?.correct || 0) / Math.max(1, skillCounts.listening?.total || 1)) * 30),
      realUse: Math.round(((skillCounts.pragmatics?.correct || 0) / Math.max(1, skillCounts.pragmatics?.total || 1)) * 30),
    });
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const currentQ: MockTestQuestion | undefined = activeTest?.questions[currentQuestionIndex];

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {!activeTest ? (
        /* Test Catalog */
        <div>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#F7F8FF] flex items-center gap-2">
                <span>Kiểm Tra Tiến Độ Định Kỳ & Thi Thử</span>
                <span className="text-xs font-semibold text-[#FFC857] bg-[#FFC857]/15 px-2.5 py-0.5 rounded-full border border-[#FFC857]/30">
                  Chuẩn Khung CEFR
                </span>
              </h1>
              <p className="text-xs text-[#AAB6CC] mt-0.5">
                Các bài thi mô phỏng đo lường chính xác năng lực thực chiến, chẩn đoán lỗ hổng kiến thức và cập nhật lộ trình thích ứng.
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTests.map((test) => (
              <div
                key={test.id}
                onClick={() => handleStartTest(test)}
                className="group rounded-2xl border border-[#1E2C52] bg-[#121B33] p-5 shadow-lg hover:border-[#FFC857]/50 hover:bg-[#172242] transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-lg bg-[#0B1020] px-2.5 py-1 text-[#FFC857] font-mono font-bold border border-[#1E2C52]">
                      Mục tiêu: {test.targetLevel}
                    </span>
                    <span className="flex items-center gap-1 text-[#AAB6CC]">
                      <Clock className="w-3.5 h-3.5 text-[#FFC857]" />
                      <span>{test.timeLimitMinutes} phút</span>
                    </span>
                  </div>

                  <h3 className="mt-3.5 text-base font-bold text-[#F7F8FF] group-hover:text-[#FFC857] transition">
                    {test.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#AAB6CC] leading-relaxed">
                    {test.subtitle}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-[#1E2C52] flex items-center justify-between text-xs text-[#AAB6CC]">
                  <span>{test.questions.length} câu hỏi đa kỹ năng</span>
                  <span className="font-semibold text-[#FFC857] group-hover:translate-x-1 transition-transform">
                    Bắt đầu làm bài →
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : !isSubmitted && currentQ ? (
        /* In-Test Interface */
        <div className="mx-auto max-w-2xl space-y-4">
          {/* Top Bar with Timer and Progress */}
          <div className="flex items-center justify-between rounded-2xl bg-[#121B33] border border-[#1E2C52] px-4 py-3 shadow-md">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#F7F8FF]">
                Câu {currentQuestionIndex + 1} / {activeTest.questions.length}
              </span>
              <span className="text-[#1E2C52]">•</span>
              <span className="rounded-md bg-[#0B1020] px-2 py-0.5 text-[10px] font-bold text-[#FFC857] uppercase border border-[#1E2C52]">
                {currentQ.skill}
              </span>
            </div>

            <div className="flex items-center gap-2 font-mono text-sm font-bold text-[#FFC857]">
              <Clock className="w-4 h-4 animate-pulse" />
              <span>{formatTimer(secondsRemaining)}</span>
            </div>
          </div>

          {/* Question Box */}
          <div className="rounded-3xl border border-[#1E2C52] bg-[#121B33] p-6 shadow-xl space-y-4">
            {/* Reading passage if present */}
            {currentQ.contextPassage && (
              <div className="rounded-2xl bg-[#0B1020] p-4 border border-[#1E2C52] text-xs text-[#AAB6CC] leading-relaxed italic">
                <span className="font-bold text-[#FFC857] block mb-1 uppercase tracking-wider not-italic">
                  Đoạn văn đọc hiểu:
                </span>
                "{currentQ.contextPassage}"
              </div>
            )}

            {/* Listening script with TTS player */}
            {currentQ.audioScript && (
              <div className="rounded-2xl bg-[#0B1020] p-4 border border-[#1E2C52] text-xs text-[#AAB6CC]">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-[#38D9F2] uppercase tracking-wider flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4" />
                    <span>Hội thoại nghe hiểu:</span>
                  </span>
                  <button
                    onClick={() => speakText(currentQ.audioScript || '', selectedLanguage)}
                    className="flex items-center gap-1 rounded-xl bg-[#38D9F2]/15 border border-[#38D9F2]/30 px-3 py-1 text-xs font-semibold text-[#38D9F2] hover:bg-[#38D9F2]/25 transition cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Phát âm thanh hội thoại</span>
                  </button>
                </div>
                <p className="whitespace-pre-line text-[#F7F8FF] italic font-sans leading-relaxed">
                  {currentQ.audioScript}
                </p>
              </div>
            )}

            {/* Prompt text */}
            <p className="text-sm sm:text-base font-semibold text-[#F7F8FF] whitespace-pre-line leading-relaxed">
              {currentQ.prompt}
            </p>

            {/* Options */}
            <div className="space-y-2 pt-2">
              {currentQ.options.map((option, idx) => {
                const isSelected = answers[currentQ.id] === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectAnswer(currentQ.id, idx)}
                    className={`w-full text-left rounded-xl p-3.5 text-xs sm:text-sm transition cursor-pointer border ${
                      isSelected
                        ? 'bg-[#FFC857]/15 border-[#FFC857] text-[#FFC857] shadow-sm'
                        : 'bg-[#0B1020] border-[#1E2C52] hover:border-[#2A3B6B] text-[#F7F8FF]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#1E2C52] text-xs font-mono font-bold">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="flex-1 font-medium leading-relaxed">{option}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center justify-between pt-2">
            <button
              disabled={currentQuestionIndex === 0}
              onClick={() => setCurrentQuestionIndex((prev) => prev - 1)}
              className="rounded-xl px-4 py-2 text-xs font-medium text-[#AAB6CC] hover:text-[#F7F8FF] disabled:opacity-30 disabled:cursor-not-allowed transition"
            >
              ← Câu trước
            </button>

            {currentQuestionIndex < activeTest.questions.length - 1 ? (
              <button
                onClick={() => setCurrentQuestionIndex((prev) => prev + 1)}
                className="rounded-xl bg-[#172242] hover:bg-[#1E2C52] px-5 py-2 text-xs font-semibold text-[#F7F8FF] transition border border-[#1E2C52]"
              >
                Câu tiếp theo →
              </button>
            ) : (
              <button
                onClick={handleSubmitTest}
                className="rounded-xl gradient-hero-btn px-6 py-2.5 text-xs font-bold text-[#0B1020] shadow-lg transition cursor-pointer"
              >
                Nộp bài & Chẩn đoán kết quả
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Test Results & Detailed In-Depth Diagnostic Feedback */
        <div className="mx-auto max-w-2xl space-y-6">
          {(() => {
            if (!activeTest) return null;
            let correctCount = 0;
            activeTest.questions.forEach((q) => {
              if (answers[q.id] === q.correctAnswerIndex) correctCount++;
            });
            const scorePercent = Math.round((correctCount / activeTest.questions.length) * 100);

            return (
              <>
                <div className="rounded-3xl border border-[#1E2C52] bg-[#121B33] p-6 sm:p-8 text-center shadow-xl">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFC857]/15 border border-[#FFC857]/30 text-[#FFC857]">
                    <Award className="w-8 h-8" />
                  </div>

                  <h2 className="mt-4 text-xl font-extrabold text-[#F7F8FF]">Kết Quả Chẩn Đoán Trình Độ</h2>
                  <p className="mt-1 text-xs text-[#AAB6CC]">
                    Bài thi: {activeTest.title}
                  </p>

                  <div className="mt-6 grid grid-cols-3 gap-3">
                    <div className="rounded-2xl bg-[#0B1020] p-3.5 border border-[#1E2C52]">
                      <span className="text-[11px] text-[#7483A3] block uppercase font-bold">Điểm số</span>
                      <span className="text-2xl font-bold text-[#FFC857] font-mono">
                        {correctCount}/{activeTest.questions.length}
                      </span>
                    </div>
                    <div className="rounded-2xl bg-[#0B1020] p-3.5 border border-[#1E2C52]">
                      <span className="text-[11px] text-[#7483A3] block uppercase font-bold">Độ chính xác</span>
                      <span className="text-2xl font-bold text-[#21C995] font-mono">
                        {scorePercent}%
                      </span>
                    </div>
                    <div className="rounded-2xl bg-[#0B1020] p-3.5 border border-[#1E2C52]">
                      <span className="text-[11px] text-[#7483A3] block uppercase font-bold">Ước lượng CEFR</span>
                      <span className="text-2xl font-bold text-[#38D9F2] font-mono">
                        {userProfile.currentLevel}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 flex justify-center gap-3">
                    <button
                      onClick={() => handleStartTest(activeTest)}
                      className="flex items-center gap-1.5 rounded-xl bg-[#172242] px-4 py-2 text-xs font-semibold text-[#AAB6CC] hover:text-[#F7F8FF] transition border border-[#1E2C52]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Làm lại bài thi</span>
                    </button>
                    <button
                      onClick={() => setActiveTest(null)}
                      className="rounded-xl gradient-hero-btn px-5 py-2 text-xs font-bold text-[#0B1020] transition cursor-pointer"
                    >
                      Xem các bài thi khác
                    </button>
                  </div>
                </div>

                {/* Question-by-Question Diagnostic Review */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-[#F7F8FF] uppercase tracking-wider flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#FFC857]" />
                    <span>Giải Thích Sư Phạm Chi Tiết Từng Câu</span>
                  </h3>

                  <div className="space-y-3">
                    {activeTest.questions.map((q, idx) => {
                      const userAns = answers[q.id];
                      const isCorrect = userAns === q.correctAnswerIndex;
                      return (
                        <div
                          key={q.id}
                          className={`rounded-2xl p-5 border text-xs space-y-3 shadow-md ${
                            isCorrect
                              ? 'bg-[#121B33] border-[#21C995]/30'
                              : 'bg-[#121B33] border-[#FF7A90]/30'
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <span className="font-bold text-[#F7F8FF]">
                              Câu {idx + 1} ({q.skill.toUpperCase()}):
                            </span>
                            <span
                              className={`flex items-center gap-1 text-[11px] font-semibold ${
                                isCorrect ? 'text-[#21C995]' : 'text-[#FF7A90]'
                              }`}
                            >
                              {isCorrect ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Đúng</span>
                                </>
                              ) : (
                                <>
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>Chưa đúng</span>
                                </>
                              )}
                            </span>
                          </div>

                          <p className="text-sm text-[#F7F8FF] font-medium whitespace-pre-line leading-relaxed">
                            {q.prompt}
                          </p>

                          <div className="space-y-1 text-[#AAB6CC]">
                            <div>
                              <span className="text-[#7483A3]">Bạn đã chọn: </span>
                              <span className={isCorrect ? 'text-[#21C995] font-bold' : 'text-[#FF7A90] font-bold'}>
                                {userAns !== undefined ? q.options[userAns] : 'Chưa chọn'}
                              </span>
                            </div>
                            {!isCorrect && (
                              <div>
                                <span className="text-[#7483A3]">Đáp án chuẩn: </span>
                                <span className="text-[#21C995] font-bold">
                                  {q.options[q.correctAnswerIndex]}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="rounded-xl bg-[#0B1020] p-3.5 border border-[#1E2C52] leading-relaxed text-[#AAB6CC]">
                            <span className="font-bold text-[#FFC857] block mb-1">
                              💡 Phân tích sư phạm:
                            </span>
                            {q.explanationVi}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
};
