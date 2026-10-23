import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  MessageSquare,
  Sparkles,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { DialogueTurn, Scenario } from '../../types/index.ts';
import { speakText } from '../../utils/speech.ts';
import { playChime } from '../../utils/notifications.ts';

export const ScenarioPlayer: React.FC = () => {
  const { scenarios, selectedLanguage, updateSkillRadar, recordStudyMinutes } = useApp();

  const [activeScenario, setActiveScenario] = useState<Scenario | null>(null);
  const [currentTurnIndex, setCurrentTurnIndex] = useState<number>(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState<boolean>(false);
  const [completedTurns, setCompletedTurns] = useState<Record<number, string>>({});
  const [showKeyExpressions, setShowKeyExpressions] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  const filteredScenarios = scenarios.filter((s) => s.language === selectedLanguage);

  const handleStartScenario = (scenario: Scenario) => {
    setActiveScenario(scenario);
    setCurrentTurnIndex(0);
    setSelectedOptionId(null);
    setShowFeedback(false);
    setCompletedTurns({});
    setIsCompleted(false);
    setShowKeyExpressions(false);
  };

  const handleSelectOption = (optionId: string) => {
    setSelectedOptionId(optionId);
    setShowFeedback(true);
    playChime('click');
  };

  const handleProceedTurn = () => {
    if (!activeScenario) return;
    if (selectedOptionId) {
      setCompletedTurns((prev) => ({ ...prev, [currentTurnIndex]: selectedOptionId }));
    }

    setShowFeedback(false);
    setSelectedOptionId(null);

    if (currentTurnIndex < activeScenario.dialogue.length - 1) {
      setCurrentTurnIndex((prev) => prev + 1);
    } else {
      // Completed scenario!
      setIsCompleted(true);
      playChime('complete');
      updateSkillRadar({ realUse: 4, reflex: 3, listening: 3 });
      recordStudyMinutes(8);
    }
  };

  const currentTurn: DialogueTurn | undefined = activeScenario?.dialogue[currentTurnIndex];

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Header */}
      {!activeScenario ? (
        <div>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#F7F8FF] flex items-center gap-2">
                <span>Bài Tập Tình Huống Thực Tế</span>
                <span className="text-xs font-semibold text-[#38D9F2] bg-[#38D9F2]/15 px-2.5 py-0.5 rounded-full border border-[#38D9F2]/30">
                  Interactive Roleplay
                </span>
              </h1>
              <p className="text-xs text-[#AAB6CC] mt-0.5">
                Rèn luyện khả năng phản xạ và văn hóa giao tiếp trong các ngữ cảnh đời thực: sân bay, họp hành, thương thảo, gọi món.
              </p>
            </div>
          </div>

          {/* Scenario Grid */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredScenarios.map((scenario) => (
              <div
                key={scenario.id}
                onClick={() => handleStartScenario(scenario)}
                className="group rounded-2xl border border-[#1E2C52] bg-[#121B33] p-5 shadow-lg hover:border-[#38D9F2]/50 hover:bg-[#172242] transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-lg bg-[#0B1020] px-2.5 py-1 text-[#38D9F2] font-mono font-bold border border-[#1E2C52]">
                      {scenario.level}
                    </span>
                    <span className="rounded-full bg-[#8057F5]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#8057F5] border border-[#8057F5]/30">
                      {scenario.category.toUpperCase()}
                    </span>
                  </div>

                  <h3 className="mt-3.5 text-base font-bold text-[#F7F8FF] group-hover:text-[#38D9F2] transition">
                    {scenario.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#AAB6CC] leading-relaxed line-clamp-2">
                    {scenario.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-[#1E2C52] flex items-center justify-between text-xs text-[#AAB6CC]">
                  <div className="flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-[#38D9F2]" />
                    <span>{scenario.dialogue.length} lượt tương tác</span>
                  </div>
                  <span className="font-semibold text-[#38D9F2] group-hover:translate-x-1 transition-transform">
                    Bắt đầu nhập vai →
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Active Scenario Player View */
        <div className="mx-auto max-w-2xl space-y-4">
          {/* Back button & Scenario title */}
          <div className="flex items-center justify-between pb-2 border-b border-[#1E2C52]">
            <button
              onClick={() => setActiveScenario(null)}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#AAB6CC] hover:text-[#F7F8FF] transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại danh sách tình huống</span>
            </button>

            <button
              onClick={() => setShowKeyExpressions(!showKeyExpressions)}
              className="rounded-xl border border-[#38D9F2]/30 bg-[#38D9F2]/10 px-3 py-1 text-xs font-bold text-[#38D9F2] hover:bg-[#38D9F2]/20 transition cursor-pointer"
            >
              {showKeyExpressions ? 'Đóng cụm từ cốt lõi' : '✨ Cụm từ vàng'}
            </button>
          </div>

          {/* Context box */}
          <div className="rounded-2xl bg-[#121B33] p-4 border border-[#1E2C52] text-xs text-[#AAB6CC] leading-relaxed shadow-md">
            <span className="font-bold text-[#38D9F2] uppercase tracking-wide mr-1.5">Bối cảnh:</span>
            <span className="text-[#F7F8FF]">{activeScenario.situationContext}</span>
          </div>

          {/* Key expressions toggle drawer */}
          {showKeyExpressions && (
            <div className="rounded-2xl bg-[#121B33] border border-[#38D9F2]/40 p-4 space-y-3 animate-fadeIn shadow-xl">
              <h4 className="text-xs font-bold text-[#38D9F2] uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Cụm Từ Trọng Tâm Trong Tình Huống Này</span>
              </h4>
              <div className="space-y-2">
                {activeScenario.keyExpressions.map((expr, i) => (
                  <div key={i} className="rounded-xl bg-[#0B1020] p-3 border border-[#1E2C52] text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#F7F8FF] font-mono">{expr.phrase}</span>
                      <button
                        onClick={() => speakText(expr.phrase, selectedLanguage)}
                        className="text-[#38D9F2] hover:text-[#38D9F2]/80 transition p-1"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[#AAB6CC] mt-0.5">{expr.meaningVi}</p>
                    <p className="text-[11px] text-[#7483A3] mt-0.5 italic">Ứng dụng: {expr.realLifeUsage}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!isCompleted && currentTurn ? (
            <div className="space-y-4">
              {/* Partner speech bubble */}
              <div className="rounded-2xl border border-[#1E2C52] bg-[#121B33] p-5 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{currentTurn.avatar}</span>
                    <div>
                      <span className="text-xs font-bold text-[#F7F8FF]">{currentTurn.speaker}</span>
                      <span className="block text-[10px] text-[#7483A3]">Đối tác hội thoại</span>
                    </div>
                  </div>

                  <button
                    onClick={() => speakText(currentTurn.text, selectedLanguage)}
                    className="flex items-center gap-1 rounded-xl bg-[#38D9F2]/15 border border-[#38D9F2]/30 px-2.5 py-1 text-xs font-semibold text-[#38D9F2] hover:bg-[#38D9F2]/25 transition cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Nghe audio</span>
                  </button>
                </div>

                <div className="mt-3.5 space-y-1.5">
                  <p className="text-base sm:text-lg font-medium text-[#F7F8FF] leading-relaxed font-sans">
                    "{currentTurn.text}"
                  </p>
                  <p className="text-xs text-[#AAB6CC] italic">
                    Dịch: {currentTurn.translationVi}
                  </p>
                </div>
              </div>

              {/* Learner turn choices */}
              {currentTurn.options && (
                <div className="space-y-2.5 pt-2">
                  <span className="text-xs font-bold text-[#AAB6CC] uppercase tracking-wider block">
                    Lựa chọn phản xạ của bạn (Chọn cách diễn đạt tự nhiên nhất):
                  </span>

                  <div className="space-y-2">
                    {currentTurn.options.map((option) => {
                      const isSelected = selectedOptionId === option.id;
                      return (
                        <button
                          key={option.id}
                          disabled={showFeedback}
                          onClick={() => handleSelectOption(option.id)}
                          className={`w-full text-left rounded-xl p-3.5 text-xs sm:text-sm transition cursor-pointer border ${
                            isSelected
                              ? option.isOptimal
                                ? 'bg-[#21C995]/20 border-[#21C995] text-[#21C995]'
                                : 'bg-[#FF7A90]/20 border-[#FF7A90] text-[#FF7A90]'
                              : 'bg-[#121B33] border-[#1E2C52] hover:border-[#2A3B6B] text-[#F7F8FF]'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#1E2C52] text-[10px] font-bold">
                              {isSelected ? (option.isOptimal ? '✓' : '✗') : ''}
                            </span>
                            <div className="flex-1">
                              <p className="font-medium leading-relaxed">{option.text}</p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Feedback Drawer after choosing */}
              {showFeedback && selectedOptionId && (
                <div className="space-y-3 pt-2 animate-fadeIn">
                  {(() => {
                    const opt = currentTurn.options?.find((o) => o.id === selectedOptionId);
                    if (!opt) return null;
                    return (
                      <div
                        className={`rounded-2xl p-4 border text-xs leading-relaxed ${
                          opt.isOptimal
                            ? 'bg-[#21C995]/15 border-[#21C995]/30 text-[#21C995]'
                            : 'bg-[#FF7A90]/15 border-[#FF7A90]/30 text-[#FF7A90]'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold mb-1">
                          {opt.isOptimal ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-[#21C995]" />
                              <span className="text-[#21C995]">Phản xạ tự nhiên chuẩn bản xứ!</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4 text-[#FF7A90]" />
                              <span className="text-[#FF7A90]">Cần cải thiện sắc thái:</span>
                            </>
                          )}
                        </div>
                        <p className="mt-1 text-[#AAB6CC]">{opt.feedback}</p>
                      </div>
                    );
                  })()}

                  <div className="flex justify-end pt-2">
                    <button
                      onClick={handleProceedTurn}
                      className="rounded-xl gradient-hero-btn px-5 py-2.5 text-xs font-bold text-[#0B1020] transition cursor-pointer shadow-lg"
                    >
                      Tiếp tục lượt hội thoại →
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Scenario Completed Report */
            <div className="rounded-2xl border border-[#1E2C52] bg-[#121B33] p-8 text-center shadow-xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#21C995]/15 border border-[#21C995]/30 text-[#21C995]">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#F7F8FF]">Hoàn Thành Nhập Vai Thực Tế!</h3>
              <p className="mt-1 text-xs text-[#AAB6CC]">
                Bạn đã xử lý trọn vẹn tình huống "{activeScenario.title}" với các lựa chọn ngôn ngữ phù hợp bối cảnh.
              </p>

              <div className="mt-6 rounded-xl bg-[#0B1020] p-4 border border-[#1E2C52] text-left space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#AAB6CC]">Chỉ số Ứng dụng Thực tế (Real Use):</span>
                  <span className="font-bold text-[#38D9F2]">+4 điểm</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#AAB6CC]">Thời gian luyện tập ghi nhận:</span>
                  <span className="font-bold text-[#F7F8FF]">8 phút</span>
                </div>
              </div>

              <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
                <button
                  onClick={() => handleStartScenario(activeScenario)}
                  className="rounded-xl bg-[#172242] hover:bg-[#1E2C52] px-4 py-2 text-xs font-semibold text-[#AAB6CC] hover:text-[#F7F8FF] transition"
                >
                  Thực hành lại tình huống này
                </button>
                <button
                  onClick={() => setActiveScenario(null)}
                  className="rounded-xl gradient-hero-btn px-5 py-2 text-xs font-bold text-[#0B1020] transition"
                >
                  Khám phá tình huống khác
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
