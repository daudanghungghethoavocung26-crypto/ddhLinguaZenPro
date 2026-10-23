import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  Flame,
  Layers,
  Play,
  Plus,
  RotateCw,
  Sparkles,
  Star,
  Target,
  Trophy,
  Volume2,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { Flashcard, SRSGrade } from '../../types/index.ts';
import { calculateRetentionRate, getTodayDateString } from '../../utils/srsEngine.ts';
import { speakText } from '../../utils/speech.ts';
import { playChime } from '../../utils/notifications.ts';
import { PronunciationTrainer } from './PronunciationTrainer.tsx';
import { TypingModeCard } from './TypingModeCard.tsx';

export const SRSReviewView: React.FC = () => {
  const {
    decks,
    flashcards,
    dueCards,
    gradeCard,
    addCustomCard,
    selectedLanguage,
    setSelectedLanguage,
    userProfile,
    updateUserProfile,
    setActiveTab,
  } = useApp();

  const [selectedDeckId, setSelectedDeckId] = useState<string>('all');
  const [sessionSize, setSessionSize] = useState<3 | 6 | 10 | 'all'>(6);
  const [isReviewing, setIsReviewing] = useState<boolean>(false);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [studyMode, setStudyMode] = useState<'flip' | 'typing'>('flip');
  const [clozeMode, setClozeMode] = useState<boolean>(false);
  const [clozeInput, setClozeInput] = useState<string>('');
  const [showClozeResult, setShowClozeResult] = useState<boolean>(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [floatingXP, setFloatingXP] = useState<number | null>(null);
  const [sessionCompleted, setSessionCompleted] = useState<boolean>(false);
  const [sessionReviewedCount, setSessionReviewedCount] = useState<number>(0);

  // Filter due cards based on active deck filter
  const activeDueCards = useMemo(() => {
    if (selectedDeckId === 'all') return dueCards;
    return dueCards.filter((c) => c.deckId === selectedDeckId);
  }, [dueCards, selectedDeckId]);

  // Current session queue
  const sessionQueue = useMemo(() => {
    if (sessionSize === 'all') return activeDueCards;
    return activeDueCards.slice(0, sessionSize);
  }, [activeDueCards, sessionSize]);

  const currentCard: Flashcard | undefined = sessionQueue[currentIndex];

  const handleStartSession = (customDeckId?: string) => {
    if (customDeckId) {
      setSelectedDeckId(customDeckId);
    }
    setCurrentIndex(0);
    setIsFlipped(false);
    setClozeInput('');
    setShowClozeResult(false);
    setSessionCompleted(false);
    setSessionReviewedCount(0);
    setIsReviewing(true);
    playChime('click');
  };

  const handleGrade = (grade: SRSGrade) => {
    if (!currentCard) return;

    const gainedXP = grade === 4 ? 20 : grade === 3 ? 15 : grade === 2 ? 10 : 5;
    setFloatingXP(gainedXP);
    setTimeout(() => setFloatingXP(null), 1000);

    gradeCard(currentCard.id, grade);
    setIsFlipped(false);
    setClozeInput('');
    setShowClozeResult(false);
    setSessionReviewedCount((prev) => prev + 1);

    if (currentIndex >= sessionQueue.length - 1) {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
      });
      setSessionCompleted(true);
      playChime('success');
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handleSpeak = (text: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    speakText(text, selectedLanguage);
  };

  // Keyboard shortcut listeners (Space = Flip, 1-4 = Grade, A = Audio)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isReviewing || sessionCompleted) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.key === 'a' || e.key === 'A') {
        if (currentCard) {
          handleSpeak(currentCard.targetWord);
        }
      } else if (isFlipped) {
        if (e.key === '1') handleGrade(1);
        else if (e.key === '2') handleGrade(2);
        else if (e.key === '3') handleGrade(3);
        else if (e.key === '4') handleGrade(4);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isReviewing, isFlipped, currentCard, sessionCompleted]);

  const handleCheckCloze = (e: React.FormEvent) => {
    e.preventDefault();
    setShowClozeResult(true);
    setIsFlipped(true);
  };

  // Real statistics computation
  const currentLangCards = flashcards.filter((c) => c.language === selectedLanguage);
  const retentionScore = calculateRetentionRate(currentLangCards);
  const dailyTarget = userProfile.dailyCardsTarget || 20;
  const todayCount = userProfile.todayReviewedCount || 0;
  const dailyProgressPercent = Math.min(100, Math.round((todayCount / dailyTarget) * 100));
  const remainingToday = Math.max(0, dailyTarget - todayCount);
  const masteredCount = currentLangCards.filter(
    (c) => c.srs.state === 'mastered' || c.srs.intervalDays >= 14
  ).length;

  // Selected deck details
  const selectedDeck = decks.find((d) => d.id === selectedDeckId);

  // Language color system
  const getLanguageTag = (lang: string) => {
    switch (lang) {
      case 'en':
        return {
          name: 'English',
          color: 'text-[#38D9F2] bg-[#38D9F2]/10 border-[#38D9F2]/30',
          accent: '#38D9F2',
        };
      case 'ja':
        return {
          name: 'Japanese',
          color: 'text-[#FFC857] bg-[#FFC857]/10 border-[#FFC857]/30',
          accent: '#FFC857',
        };
      case 'zh':
        return {
          name: 'Chinese',
          color: 'text-[#21C995] bg-[#21C995]/10 border-[#21C995]/30',
          accent: '#21C995',
        };
      case 'ko':
        return {
          name: 'Korean',
          color: 'text-[#FF7A90] bg-[#FF7A90]/10 border-[#FF7A90]/30',
          accent: '#FF7A90',
        };
      default:
        return {
          name: lang.toUpperCase(),
          color: 'text-[#8057F5] bg-[#8057F5]/10 border-[#8057F5]/30',
          accent: '#8057F5',
        };
    }
  };

  // SVG Progress Ring calculations
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (dailyProgressPercent / 100) * circumference;

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      {/* ========================================================================= */}
      {/* SECTION 1: DAILY LEARNING HERO & STUDY PLAN DASHBOARD                      */}
      {/* ========================================================================= */}
      {!isReviewing ? (
        <>
          {/* Daily Learning Hero Card */}
          <div className="relative overflow-hidden rounded-3xl border border-[#1E2C52] bg-gradient-to-br from-[#121B33] via-[#121B33]/90 to-[#0B1020] p-6 sm:p-8 shadow-2xl">
            {/* Subtle CSS Decorative Ambient Lights */}
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#8057F5]/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 left-1/4 h-56 w-56 rounded-full bg-[#38D9F2]/10 blur-3xl" />

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              {/* Left Column: Learning Goal, Selection, & CTA */}
              <div className="max-w-xl space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#21C995]/15 px-2.5 py-0.5 text-xs font-bold text-[#21C995] border border-[#21C995]/30">
                    Kế hoạch hôm nay
                  </span>
                  <span className="text-xs text-[#AAB6CC]">
                    {selectedDeck ? selectedDeck.title : 'Toàn bộ kho từ vựng'}
                  </span>
                  <span className="text-[#1E2C52]">•</span>
                  <span className="text-xs font-mono font-bold text-[#38D9F2]">
                    {activeDueCards.length} từ đến hạn
                  </span>
                </div>

                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F7F8FF]">
                    Sẵn sàng cho phiên phản xạ hôm nay?
                  </h1>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#AAB6CC] leading-relaxed">
                    Hệ thống lặp lại ngắt quãng (SM-2) tự động sắp xếp những từ bạn sắp quên nhất.
                    Ôn tập đều đặn giúp tăng khả năng ghi nhớ dài hạn lên tới{' '}
                    <strong className="text-[#21C995] font-semibold">92%</strong>.
                  </p>
                </div>

                {/* Session Size Selector (3, 6, 10, All) */}
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-semibold text-[#AAB6CC] block">
                    Chọn độ dài phiên học (Session Size):
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSessionSize(3)}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        sessionSize === 3
                          ? 'bg-[#38D9F2] text-[#0B1020] shadow-md shadow-[#38D9F2]/25'
                          : 'border border-[#1E2C52] bg-[#0B1020] text-[#AAB6CC] hover:text-[#F7F8FF] hover:border-[#38D9F2]/40'
                      }`}
                    >
                      3 từ <span className="font-normal opacity-80">• Tốc hành</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSessionSize(6)}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        sessionSize === 6
                          ? 'bg-[#8057F5] text-white shadow-md shadow-[#8057F5]/30'
                          : 'border border-[#1E2C52] bg-[#0B1020] text-[#AAB6CC] hover:text-[#F7F8FF] hover:border-[#8057F5]/40'
                      }`}
                    >
                      6 từ <span className="font-normal opacity-80">• Tiêu chuẩn</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSessionSize(10)}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        sessionSize === 10
                          ? 'bg-[#21C995] text-[#0B1020] shadow-md shadow-[#21C995]/25'
                          : 'border border-[#1E2C52] bg-[#0B1020] text-[#AAB6CC] hover:text-[#F7F8FF] hover:border-[#21C995]/40'
                      }`}
                    >
                      10 từ <span className="font-normal opacity-80">• Chuyên sâu</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSessionSize('all')}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        sessionSize === 'all'
                          ? 'bg-[#FFC857] text-[#0B1020] shadow-md shadow-[#FFC857]/25'
                          : 'border border-[#1E2C52] bg-[#0B1020] text-[#AAB6CC] hover:text-[#F7F8FF] hover:border-[#FFC857]/40'
                      }`}
                    >
                      Tất cả ({activeDueCards.length})
                    </button>
                  </div>
                </div>

                {/* Primary Start Learning Button & Deck Selector */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleStartSession()}
                    disabled={activeDueCards.length === 0}
                    className="flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#8057F5] via-[#6366F1] to-[#38D9F2] px-6 py-3.5 text-xs sm:text-sm font-extrabold text-white shadow-xl shadow-[#8057F5]/35 transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>
                      {activeDueCards.length === 0
                        ? 'Đã sạch từ cần ôn!'
                        : `Bắt Đầu Học Ngay (${sessionSize === 'all' ? activeDueCards.length : Math.min(sessionSize, activeDueCards.length)} từ)`}
                    </span>
                  </button>

                  {/* Deck filter dropdown */}
                  <select
                    value={selectedDeckId}
                    onChange={(e) => setSelectedDeckId(e.target.value)}
                    className="rounded-2xl border border-[#1E2C52] bg-[#0B1020] px-3.5 py-3 text-xs font-semibold text-[#F7F8FF] focus:border-[#38D9F2] focus:outline-none cursor-pointer"
                  >
                    <option value="all">Tất cả bộ từ ({dueCards.length} từ)</option>
                    {decks
                      .filter((d) => d.language === selectedLanguage)
                      .map((deck) => {
                        const count = dueCards.filter((c) => c.deckId === deck.id).length;
                        return (
                          <option key={deck.id} value={deck.id}>
                            {deck.isMandatory ? '★ ' : ''}
                            {deck.title} ({count} từ)
                          </option>
                        );
                      })}
                  </select>

                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(true)}
                    className="flex items-center gap-1.5 rounded-2xl border border-[#1E2C52] bg-[#121B33] hover:border-[#21C995]/50 px-3.5 py-3 text-xs font-semibold text-[#AAB6CC] hover:text-[#21C995] transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#21C995]" />
                    <span className="hidden sm:inline">Thêm từ mới</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Real SVG Circular Progress Ring */}
              <div className="shrink-0 flex items-center justify-center">
                <div className="relative flex flex-col items-center justify-center rounded-3xl border border-[#1E2C52] bg-[#0B1020]/80 p-6 text-center backdrop-blur-md shadow-inner min-w-[210px]">
                  <div className="relative h-28 w-28 flex items-center justify-center">
                    <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 100 100">
                      {/* Background track */}
                      <circle
                        cx="50"
                        cy="50"
                        r={radius}
                        className="text-[#1E2C52]"
                        strokeWidth="8"
                        stroke="currentColor"
                        fill="transparent"
                      />
                      {/* Animated Progress Ring */}
                      <circle
                        cx="50"
                        cy="50"
                        r={radius}
                        stroke="url(#heroProgressGradient)"
                        strokeWidth="8"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        fill="transparent"
                        className="transition-all duration-700 ease-out"
                      />
                      <defs>
                        <linearGradient id="heroProgressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#8057F5" />
                          <stop offset="50%" stopColor="#38D9F2" />
                          <stop offset="100%" stopColor="#21C995" />
                        </linearGradient>
                      </defs>
                    </svg>

                    {/* Inner Center Metrics */}
                    <div className="absolute flex flex-col items-center justify-center">
                      <span className="text-xl font-extrabold text-[#F7F8FF] font-mono leading-none">
                        {dailyProgressPercent}%
                      </span>
                      <span className="text-[10px] text-[#AAB6CC] font-semibold mt-1">mục tiêu</span>
                    </div>
                  </div>

                  <div className="mt-3 text-xs space-y-0.5">
                    <div className="font-bold text-[#F7F8FF]">
                      {todayCount} / {dailyTarget} từ hôm nay
                    </div>
                    <div className="text-[11px] text-[#AAB6CC]">
                      {remainingToday === 0 ? (
                        <span className="text-[#21C995] font-semibold">✓ Đã vượt chỉ tiêu ngày!</span>
                      ) : (
                        <span>Còn thiếu <strong className="text-[#FFC857]">{remainingToday} từ</strong></span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* SECTION 2: STUDY PLAN & COLORFUL STATISTICS ROW                           */}
          {/* ========================================================================= */}
          <div>
            <div className="flex items-center justify-between mb-3 px-1">
              <h2 className="text-sm font-extrabold text-[#F7F8FF] tracking-tight flex items-center gap-2">
                <Target className="w-4 h-4 text-[#38D9F2]" />
                <span>Chỉ Số Trí Nhớ & Kế Hoạch Tuần</span>
              </h2>
              <span className="text-xs text-[#AAB6CC] font-mono">
                {currentLangCards.length} từ trong ngôn ngữ hiện tại
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {/* Stat 1: Due Cards (Urgent Reminder) */}
              <div className="rounded-2xl border border-[#FFC857]/30 bg-gradient-to-b from-[#121B33] to-[#0B1020] p-4 sm:p-5 shadow-lg relative overflow-hidden group hover:border-[#FFC857]/60 transition">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#FFC857] uppercase tracking-wider">
                    Đến Hạn Ôn
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFC857]/10 text-[#FFC857] border border-[#FFC857]/20">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-2xl sm:text-3xl font-black text-[#F7F8FF] font-mono">
                  {activeDueCards.length}
                </div>
                <p className="mt-1 text-[11px] text-[#AAB6CC] line-clamp-1">
                  Từ cần củng cố phản xạ hôm nay
                </p>
              </div>

              {/* Stat 2: Mastered Words */}
              <div className="rounded-2xl border border-[#21C995]/30 bg-gradient-to-b from-[#121B33] to-[#0B1020] p-4 sm:p-5 shadow-lg relative overflow-hidden group hover:border-[#21C995]/60 transition">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#21C995] uppercase tracking-wider">
                    Đã Thuộc Lòng
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#21C995]/10 text-[#21C995] border border-[#21C995]/20">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-2xl sm:text-3xl font-black text-[#F7F8FF] font-mono">
                  {masteredCount}
                </div>
                <p className="mt-1 text-[11px] text-[#AAB6CC] line-clamp-1">
                  Cách quãng trên 14 ngày không quên
                </p>
              </div>

              {/* Stat 3: Retention Score */}
              <div className="rounded-2xl border border-[#38D9F2]/30 bg-gradient-to-b from-[#121B33] to-[#0B1020] p-4 sm:p-5 shadow-lg relative overflow-hidden group hover:border-[#38D9F2]/60 transition">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#38D9F2] uppercase tracking-wider">
                    Độ Bền Trí Nhớ
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#38D9F2]/10 text-[#38D9F2] border border-[#38D9F2]/20">
                    <Zap className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-2xl sm:text-3xl font-black text-[#F7F8FF] font-mono">
                  {retentionScore}%
                </div>
                <p className="mt-1 text-[11px] text-[#AAB6CC] line-clamp-1">
                  Hiệu quả thuật toán SuperMemo-2
                </p>
              </div>

              {/* Stat 4: Daily Streak */}
              <div className="rounded-2xl border border-[#FF7A90]/30 bg-gradient-to-b from-[#121B33] to-[#0B1020] p-4 sm:p-5 shadow-lg relative overflow-hidden group hover:border-[#FF7A90]/60 transition">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#FF7A90] uppercase tracking-wider">
                    Chuỗi Học Tập
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FF7A90]/10 text-[#FF7A90] border border-[#FF7A90]/20">
                    <Flame className="w-4 h-4 fill-[#FF7A90]" />
                  </div>
                </div>
                <div className="mt-2 text-2xl sm:text-3xl font-black text-[#F7F8FF] font-mono">
                  {userProfile.streak} ngày
                </div>
                <p className="mt-1 text-[11px] text-[#AAB6CC] line-clamp-1">
                  {userProfile.streakFreezeEquipped > 0 ? 'Đang kích hoạt khiên đóng băng' : 'Duy trì đều đặn mỗi ngày'}
                </p>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* SECTION 3: LEARNING PATHS & COLOR-CODED CURRICULUM DECKS                  */}
          {/* ========================================================================= */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div>
                <h2 className="text-sm font-extrabold text-[#F7F8FF] tracking-tight flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#8057F5]" />
                  <span>Lộ Trình Học & Các Bộ Từ Vựng Theo Ngôn Ngữ</span>
                </h2>
                <p className="text-xs text-[#AAB6CC] mt-0.5">
                  Phân biệt rõ ràng theo ngôn ngữ và mục tiêu: Tiếng Anh (Cyan), Tiếng Nhật (Amber), Tiếng Trung (Emerald), Tiếng Hàn (Coral).
                </p>
              </div>

              <button
                onClick={() => setActiveTab('vault')}
                className="text-xs text-[#38D9F2] hover:underline font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>Xem kho từ vựng chi tiết</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Decks Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {decks.map((deck) => {
                const langConfig = getLanguageTag(deck.language);
                const deckCards = flashcards.filter((c) => c.deckId === deck.id);
                const deckDue = dueCards.filter((c) => c.deckId === deck.id).length;
                const deckMastered = deckCards.filter(
                  (c) => c.srs.state === 'mastered' || c.srs.intervalDays >= 14
                ).length;
                const progress =
                  deckCards.length > 0 ? Math.round((deckMastered / deckCards.length) * 100) : 0;
                const isCurrentLang = deck.language === selectedLanguage;

                return (
                  <div
                    key={deck.id}
                    className={`rounded-3xl border p-5 transition-all duration-200 flex flex-col justify-between gap-4 ${
                      isCurrentLang
                        ? 'border-[#1E2C52] bg-gradient-to-b from-[#121B33] to-[#0B1020] shadow-lg hover:border-[#38D9F2]/50'
                        : 'border-[#1E2C52]/50 bg-[#0B1020]/60 opacity-80 hover:opacity-100 hover:border-[#1E2C52]'
                    }`}
                  >
                    <div>
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5">
                          <span className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold border ${langConfig.color}`}>
                            {langConfig.name}
                          </span>
                          <span className="rounded-md bg-[#121B33] border border-[#1E2C52] px-2 py-0.5 text-[10px] font-mono text-[#F7F8FF]">
                            {deck.level}
                          </span>
                        </div>

                        {deck.isMandatory && (
                          <span className="flex items-center gap-1 rounded-md bg-[#FFC857]/15 border border-[#FFC857]/30 px-2 py-0.5 text-[10px] font-bold text-[#FFC857]">
                            <Star className="w-3 h-3 fill-[#FFC857]" />
                            <span>Bắt buộc</span>
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-extrabold text-[#F7F8FF] tracking-tight">
                        {deck.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#AAB6CC] line-clamp-2 leading-relaxed">
                        {deck.description}
                      </p>
                    </div>

                    {/* Progress Bar & Actions */}
                    <div className="space-y-3 pt-2 border-t border-[#1E2C52]/80">
                      <div className="flex items-center justify-between text-xs text-[#AAB6CC]">
                        <span>
                          {deckCards.length} từ ({deckMastered} đã thuộc)
                        </span>
                        <span className="font-mono font-bold text-[#21C995]">{progress}%</span>
                      </div>

                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0B1020] border border-[#1E2C52]">
                        <div
                          className="h-full bg-gradient-to-r from-[#21C995] to-[#38D9F2] transition-all duration-300"
                          style={{ width: `${progress}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-[#AAB6CC]">
                          {deckDue > 0 ? (
                            <strong className="text-[#FFC857]">{deckDue} từ cần ôn hôm nay</strong>
                          ) : (
                            <span className="text-[#21C995]">Đã ôn xong hôm nay</span>
                          )}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            if (deck.language !== selectedLanguage) {
                              setSelectedLanguage(deck.language as any);
                            }
                            handleStartSession(deck.id);
                          }}
                          className="flex items-center gap-1.5 rounded-xl bg-[#121B33] hover:bg-[#172242] border border-[#1E2C52] hover:border-[#38D9F2]/60 px-3 py-1.5 text-xs font-bold text-[#F7F8FF] hover:text-[#38D9F2] transition cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Ôn tập bộ này</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        /* ========================================================================= */
        /* SECTION 4: ACTIVE SPACED REPETITION FLASHCARD SESSION ENGINE               */
        /* ========================================================================= */
        <div className="space-y-4">
          {/* Top Session Navigation & Back Button */}
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() => setIsReviewing(false)}
              className="flex items-center gap-1.5 rounded-xl border border-[#1E2C52] bg-[#121B33] hover:bg-[#172242] px-3 py-2 text-xs font-bold text-[#AAB6CC] hover:text-[#F7F8FF] transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Thoát ra Dashboard</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#AAB6CC] font-mono hidden sm:inline">
                Bộ từ: <strong className="text-[#F7F8FF]">{selectedDeck ? selectedDeck.title : 'Tất cả'}</strong>
              </span>

              {/* Study Mode Segmented Switcher (Flip vs Typing Practice) */}
              <div className="flex rounded-xl bg-[#0B1020] p-1 border border-[#1E2C52] shadow-inner">
                <button
                  type="button"
                  onClick={() => setStudyMode('flip')}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                    studyMode === 'flip'
                      ? 'bg-[#38D9F2] text-[#0B1020] shadow-sm'
                      : 'text-[#AAB6CC] hover:text-[#F7F8FF]'
                  }`}
                >
                  <span>🎴 Thẻ lật</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStudyMode('typing')}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                    studyMode === 'typing'
                      ? 'bg-gradient-to-r from-[#8057F5] to-[#38D9F2] text-white shadow-sm'
                      : 'text-[#AAB6CC] hover:text-[#F7F8FF]'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5 text-[#FFC857]" />
                  <span>✍️ Luyện viết Active Recall</span>
                </button>
              </div>

              {/* Cloze Toggle in Flip Mode */}
              {studyMode === 'flip' && (
                <button
                  onClick={() => {
                    setClozeMode(!clozeMode);
                    setShowClozeResult(false);
                  }}
                  className={`flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold transition cursor-pointer border ${
                    clozeMode
                      ? 'bg-[#38D9F2]/15 text-[#38D9F2] border-[#38D9F2]/40'
                      : 'text-[#AAB6CC] hover:text-[#F7F8FF] bg-[#121B33] border-[#1E2C52]'
                  }`}
                >
                  <span>Điền khuyết</span>
                </button>
              )}
            </div>
          </div>

          {/* Session Progress Bar */}
          {!sessionCompleted && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#AAB6CC]">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#38D9F2]">
                    Thẻ {currentIndex + 1} / {sessionQueue.length}
                  </span>
                  <span className="text-[#1E2C52]">•</span>
                  {currentCard && (
                    <span className="rounded bg-[#121B33] px-2 py-0.5 text-[10px] font-mono text-[#F7F8FF] border border-[#1E2C52]">
                      {currentCard.level}
                    </span>
                  )}
                  <span className="text-[#1E2C52]">•</span>
                  <span className="text-[11px] text-[#AAB6CC]">
                    Lặp lại lần {currentCard?.srs.repetition || 1}
                  </span>
                </div>

                <span className="text-xs font-mono text-[#21C995]">
                  +{sessionReviewedCount * 15} XP phiên này
                </span>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0B1020] border border-[#1E2C52]">
                <div
                  className="h-full bg-gradient-to-r from-[#8057F5] via-[#38D9F2] to-[#21C995] transition-all duration-300"
                  style={{ width: `${((currentIndex + 1) / sessionQueue.length) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Flashcard Body */}
          {!sessionCompleted && currentCard ? (
            <div className="space-y-4 relative">
              {/* Floating XP Reward Badge */}
              {floatingXP && (
                <div className="absolute -top-4 right-4 z-30 animate-bounce rounded-full bg-gradient-to-r from-[#8057F5] to-[#38D9F2] px-3.5 py-1 text-xs font-black text-white shadow-xl shadow-[#8057F5]/50">
                  +{floatingXP} XP 🔥
                </div>
              )}
              {/* Active Recall Typing Mode vs Traditional Flip Card */}
              {studyMode === 'typing' ? (
                <TypingModeCard
                  card={currentCard}
                  cardIndex={currentIndex}
                  totalCards={sessionQueue.length}
                  onGradeSubmit={(grade) => handleGrade(grade)}
                  onSpeak={(txt) => handleSpeak(txt)}
                />
              ) : (
                <>
                  {/* Interactive Card */}
                  <div
                onClick={() => !clozeMode && setIsFlipped(!isFlipped)}
                className="group relative min-h-[380px] rounded-3xl border border-[#1E2C52] bg-gradient-to-b from-[#121B33] via-[#121B33] to-[#0B1020] p-6 sm:p-8 shadow-2xl transition-all duration-200 hover:border-[#38D9F2]/50 cursor-pointer flex flex-col justify-between select-none"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-xl bg-[#0B1020] border border-[#1E2C52] px-3 py-1 text-xs font-mono font-bold text-[#AAB6CC] uppercase tracking-wider">
                      {currentCard.partOfSpeech}
                    </span>

                    <div className="flex items-center gap-2">
                      <PronunciationTrainer
                        targetWord={currentCard.targetWord}
                        phonetic={currentCard.phonetic}
                        language={selectedLanguage}
                        onBonusXp={(bonus) => {
                          setFloatingXP(bonus);
                          updateUserProfile({ xp: (userProfile.xp || 0) + bonus });
                          setTimeout(() => setFloatingXP(null), 1200);
                        }}
                      />

                      <button
                        onClick={(e) => handleSpeak(currentCard.targetWord, e)}
                        className="flex items-center gap-1 rounded-2xl bg-[#38D9F2]/10 hover:bg-[#38D9F2]/25 border border-[#38D9F2]/30 p-2.5 text-[#38D9F2] transition cursor-pointer shadow-sm"
                        title="Nghe phát âm chuẩn (Phím A)"
                      >
                        <Volume2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {/* Target Word / Cloze Content */}
                  <div className="mt-8 text-center">
                    {!clozeMode || isFlipped ? (
                      <>
                        <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white font-sans">
                          {currentCard.targetWord}
                        </h2>
                        <p className="mt-2 font-mono text-sm sm:text-base text-[#38D9F2] font-semibold tracking-wide">
                          {currentCard.phonetic}
                        </p>
                      </>
                    ) : (
                      <div className="py-2">
                        <p className="text-[11px] font-mono uppercase tracking-widest text-[#38D9F2] mb-3">
                          Điền từ mục tiêu vào chỗ trống
                        </p>
                        <p className="text-lg sm:text-xl text-slate-200 font-medium leading-relaxed">
                          {currentCard.clozeSentence ||
                            currentCard.exampleSentence.replace(
                              new RegExp(currentCard.targetWord, 'gi'),
                              '_____'
                            )}
                        </p>
                      </div>
                    )}

                    {/* Cloze Input Form */}
                    {clozeMode && !isFlipped && (
                      <form onSubmit={handleCheckCloze} className="mt-6 flex max-w-sm mx-auto gap-2">
                        <input
                          type="text"
                          autoFocus
                          placeholder="Nhập từ chính xác..."
                          value={clozeInput}
                          onChange={(e) => setClozeInput(e.target.value)}
                          className="flex-1 rounded-xl border border-[#1E2C52] bg-[#0B1020] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#38D9F2] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="rounded-xl bg-gradient-to-r from-[#8057F5] to-[#38D9F2] px-5 py-2.5 text-xs font-bold text-white hover:opacity-90 transition cursor-pointer"
                        >
                          Kiểm tra
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Flipped Answer & Nuances Content */}
                  {isFlipped && (
                    <div className="mt-6 space-y-4 border-t border-[#1E2C52] pt-5 animate-fadeIn text-left">
                      {/* Cloze feedback */}
                      {showClozeResult && (
                        <div
                          className={`p-3 rounded-2xl text-xs font-semibold flex items-center gap-2 border ${
                            clozeInput.trim().toLowerCase() === currentCard.targetWord.toLowerCase()
                              ? 'bg-[#21C995]/10 text-[#21C995] border-[#21C995]/30'
                              : 'bg-[#FF7A90]/10 text-[#FF7A90] border-[#FF7A90]/30'
                          }`}
                        >
                          {clozeInput.trim().toLowerCase() === currentCard.targetWord.toLowerCase() ? (
                            <>
                              <Check className="w-4 h-4 text-[#21C995]" />
                              <span>Chính xác tuyệt đối!</span>
                            </>
                          ) : (
                            <span>
                              Bạn nhập: <strong>"{clozeInput}"</strong> • Đáp án chính xác:{' '}
                              <strong>"{currentCard.targetWord}"</strong>
                            </span>
                          )}
                        </div>
                      )}

                      {/* Meaning */}
                      <div>
                        <span className="text-[10px] font-bold text-[#AAB6CC] uppercase tracking-wider block">
                          Ý nghĩa cốt lõi
                        </span>
                        <p className="text-base sm:text-lg font-bold text-white mt-0.5">
                          {currentCard.meaningVi}
                        </p>
                      </div>

                      {/* Collocation */}
                      {currentCard.collocation && (
                        <div className="rounded-2xl bg-[#0B1020] p-3.5 border border-[#1E2C52]">
                          <span className="text-[10px] font-bold text-[#38D9F2] uppercase tracking-wider block">
                            Cụm từ tự nhiên (Collocation):
                          </span>
                          <p className="text-sm font-semibold text-slate-200 mt-0.5">
                            {currentCard.collocation}
                          </p>
                        </div>
                      )}

                      {/* Nuance Note */}
                      {currentCard.nuanceNote && (
                        <div className="rounded-2xl bg-[#8057F5]/10 p-3.5 border border-[#8057F5]/30">
                          <span className="text-[10px] font-bold text-[#8057F5] uppercase tracking-wider flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Sắc thái ngữ cảnh người bản xứ:</span>
                          </span>
                          <p className="text-xs text-[#F7F8FF] mt-1 leading-relaxed">
                            {currentCard.nuanceNote}
                          </p>
                        </div>
                      )}

                      {/* Real example sentence */}
                      <div className="pt-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-[#AAB6CC] uppercase tracking-wider">
                            Ví dụ thực tế:
                          </span>
                          <button
                            onClick={(e) => handleSpeak(currentCard.exampleSentence, e)}
                            className="text-xs text-[#38D9F2] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Volume2 className="w-3 h-3" />
                            <span>Nghe câu</span>
                          </button>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-200 italic mt-1 font-sans">
                          "{currentCard.exampleSentence}"
                        </p>
                        {currentCard.exampleTranslation && (
                          <p className="text-xs text-[#AAB6CC] mt-0.5">
                            {currentCard.exampleTranslation}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Keyboard Shortcut Prompt */}
                {!isFlipped && !clozeMode && (
                  <div className="mt-8 text-center text-xs text-[#AAB6CC] flex items-center justify-center gap-2">
                    <kbd className="rounded-md border border-[#1E2C52] bg-[#0B1020] px-2 py-0.5 font-mono text-[11px] text-[#38D9F2]">
                      Phím Space
                    </kbd>
                    <span>Lật thẻ xem nghĩa & sắc thái</span>
                  </div>
                )}
              </div>

              {/* SM-2 Rating Controls with distinctive colors */}
              {isFlipped ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  {/* Rating 1: Again (Coral) */}
                  <button
                    onClick={() => handleGrade(1)}
                    className="flex flex-col items-center justify-center rounded-2xl border border-[#FF7A90]/40 bg-[#FF7A90]/10 hover:bg-[#FF7A90]/25 py-3.5 px-2 transition cursor-pointer group shadow-sm"
                  >
                    <div className="flex items-center gap-1.5">
                      <kbd className="rounded bg-[#FF7A90]/30 px-1.5 py-0.2 text-[10px] font-mono font-bold text-[#FF7A90]">
                        1
                      </kbd>
                      <span className="text-xs font-bold text-[#FF7A90]">Lại (Again)</span>
                    </div>
                    <span className="text-[10px] text-[#FF7A90]/80 mt-1 font-mono">1 ngày • Quên</span>
                  </button>

                  {/* Rating 2: Hard (Warm Amber) */}
                  <button
                    onClick={() => handleGrade(2)}
                    className="flex flex-col items-center justify-center rounded-2xl border border-[#FFC857]/40 bg-[#FFC857]/10 hover:bg-[#FFC857]/25 py-3.5 px-2 transition cursor-pointer group shadow-sm"
                  >
                    <div className="flex items-center gap-1.5">
                      <kbd className="rounded bg-[#FFC857]/30 px-1.5 py-0.2 text-[10px] font-mono font-bold text-[#FFC857]">
                        2
                      </kbd>
                      <span className="text-xs font-bold text-[#FFC857]">Khó (Hard)</span>
                    </div>
                    <span className="text-[10px] text-[#FFC857]/80 mt-1 font-mono">2 ngày • Chần chừ</span>
                  </button>

                  {/* Rating 3: Good (Emerald) */}
                  <button
                    onClick={() => handleGrade(3)}
                    className="flex flex-col items-center justify-center rounded-2xl border border-[#21C995]/40 bg-[#21C995]/10 hover:bg-[#21C995]/25 py-3.5 px-2 transition cursor-pointer group shadow-sm"
                  >
                    <div className="flex items-center gap-1.5">
                      <kbd className="rounded bg-[#21C995]/30 px-1.5 py-0.2 text-[10px] font-mono font-bold text-[#21C995]">
                        3
                      </kbd>
                      <span className="text-xs font-bold text-[#21C995]">Tốt (Good)</span>
                    </div>
                    <span className="text-[10px] text-[#21C995]/80 mt-1 font-mono">6 ngày • Nhớ chuẩn</span>
                  </button>

                  {/* Rating 4: Easy (Cyan) */}
                  <button
                    onClick={() => handleGrade(4)}
                    className="flex flex-col items-center justify-center rounded-2xl border border-[#38D9F2]/40 bg-[#38D9F2]/10 hover:bg-[#38D9F2]/25 py-3.5 px-2 transition cursor-pointer group shadow-sm"
                  >
                    <div className="flex items-center gap-1.5">
                      <kbd className="rounded bg-[#38D9F2]/30 px-1.5 py-0.2 text-[10px] font-mono font-bold text-[#38D9F2]">
                        4
                      </kbd>
                      <span className="text-xs font-bold text-[#38D9F2]">Dễ (Easy)</span>
                    </div>
                    <span className="text-[10px] text-[#38D9F2]/80 mt-1 font-mono">14 ngày • Phản xạ</span>
                  </button>
                </div>
              ) : (
                <div className="flex justify-center pt-1">
                  <button
                    onClick={() => setIsFlipped(true)}
                    className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#121B33] to-[#172242] border border-[#1E2C52] hover:border-[#38D9F2]/60 px-8 py-3 text-xs font-bold text-white transition cursor-pointer shadow-lg"
                  >
                    <Eye className="w-4 h-4 text-[#38D9F2]" />
                    <span>Xem đáp án (Phím Space)</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
            /* Celebration Complete Card */
            <div className="rounded-3xl border border-[#1E2C52] bg-gradient-to-b from-[#121B33] to-[#0B1020] p-8 text-center shadow-2xl space-y-5 animate-fadeIn">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#21C995]/15 border border-[#21C995]/30 text-[#21C995] shadow-lg">
                <Trophy className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-xl font-black text-white">Xuất Sắc! Hoàn Thành Phiên Học</h3>
                <p className="mt-1 text-xs text-[#AAB6CC] max-w-sm mx-auto leading-relaxed">
                  Bạn vừa hoàn thành xuất sắc phiên học{' '}
                  <strong className="text-[#38D9F2]">{sessionReviewedCount} từ</strong>. Tiến độ đã
                  được đồng bộ và tính vào chuỗi ngày Streak!
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 max-w-md mx-auto text-xs">
                <div className="rounded-2xl border border-[#1E2C52] bg-[#0B1020] p-3 text-left">
                  <span className="text-[10px] text-[#AAB6CC] block">Độ bền trí nhớ</span>
                  <span className="text-lg font-extrabold text-[#38D9F2] font-mono mt-0.5">
                    {retentionScore}%
                  </span>
                </div>
                <div className="rounded-2xl border border-[#1E2C52] bg-[#0B1020] p-3 text-left">
                  <span className="text-[10px] text-[#AAB6CC] block">Mục tiêu hôm nay</span>
                  <span className="text-lg font-extrabold text-[#21C995] font-mono mt-0.5">
                    {todayCount} / {dailyTarget} từ
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                {activeDueCards.length > 0 && (
                  <button
                    onClick={() => handleStartSession()}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#8057F5] to-[#38D9F2] px-6 py-3 text-xs font-bold text-white shadow-lg shadow-[#8057F5]/30 hover:opacity-95 transition cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Học tiếp phiên mới ({sessionSize === 'all' ? activeDueCards.length : Math.min(sessionSize, activeDueCards.length)} từ)</span>
                  </button>
                )}

                <button
                  onClick={() => setIsReviewing(false)}
                  className="w-full sm:w-auto rounded-2xl border border-[#1E2C52] bg-[#121B33] hover:bg-[#172242] px-6 py-3 text-xs font-bold text-[#F7F8FF] transition cursor-pointer"
                >
                  Quay lại Trang Chủ
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add Custom Card Modal */}
      {isAddModalOpen && (
        <AddCardModal
          onClose={() => setIsAddModalOpen(false)}
          onAdd={addCustomCard}
          decks={decks.filter((d) => d.language === selectedLanguage)}
          selectedLanguage={selectedLanguage}
        />
      )}
    </div>
  );
};

interface AddCardModalProps {
  onClose: () => void;
  onAdd: (card: any) => void;
  decks: any[];
  selectedLanguage: any;
}

const AddCardModal: React.FC<AddCardModalProps> = ({ onClose, onAdd, decks, selectedLanguage }) => {
  const [deckId, setDeckId] = useState(decks[0]?.id || '');
  const [targetWord, setTargetWord] = useState('');
  const [phonetic, setPhonetic] = useState('');
  const [partOfSpeech, setPartOfSpeech] = useState('noun');
  const [meaningVi, setMeaningVi] = useState('');
  const [collocation, setCollocation] = useState('');
  const [nuanceNote, setNuanceNote] = useState('');
  const [exampleSentence, setExampleSentence] = useState('');
  const [level, setLevel] = useState<'A1' | 'A2' | 'B1' | 'B2' | 'C1'>('B1');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetWord.trim() || !meaningVi.trim()) return;

    onAdd({
      deckId,
      language: selectedLanguage,
      targetWord: targetWord.trim(),
      phonetic: phonetic.trim() || `/${targetWord.toLowerCase()}/`,
      partOfSpeech,
      meaningVi: meaningVi.trim(),
      collocation: collocation.trim(),
      nuanceNote: nuanceNote.trim(),
      exampleSentence: exampleSentence.trim() || `Example sentence for ${targetWord}.`,
      exampleTranslation: '',
      level,
      isMandatory: true,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-3xl bg-[#121B33] border border-[#1E2C52] p-6 shadow-2xl space-y-4 my-8 animate-fadeIn">
        <h3 className="text-base font-extrabold text-[#F7F8FF] flex items-center gap-2">
          <span>Thêm Từ Mới Vào Bộ Từ</span>
        </h3>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-semibold text-[#AAB6CC]">Bộ từ đích</label>
              <select
                value={deckId}
                onChange={(e) => setDeckId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#1E2C52] bg-[#0B1020] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#38D9F2]"
              >
                {decks.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#AAB6CC]">Cấp độ CEFR</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as any)}
                className="mt-1 w-full rounded-xl border border-[#1E2C52] bg-[#0B1020] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#38D9F2]"
              >
                <option value="A1">A1 - Căn bản</option>
                <option value="A2">A2 - Sơ cấp</option>
                <option value="B1">B1 - Trung cấp</option>
                <option value="B2">B2 - Trung cao</option>
                <option value="C1">C1 - Nâng cao</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#AAB6CC]">Từ mục tiêu *</label>
            <input
              type="text"
              required
              placeholder="vd: leverage, meticulous"
              value={targetWord}
              onChange={(e) => setTargetWord(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#1E2C52] bg-[#0B1020] px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#38D9F2]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#AAB6CC]">Nghĩa tiếng Việt *</label>
            <input
              type="text"
              required
              placeholder="vd: tận dụng tối đa thế mạnh"
              value={meaningVi}
              onChange={(e) => setMeaningVi(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#1E2C52] bg-[#0B1020] px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#38D9F2]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#AAB6CC]">Cụm từ tự nhiên (Collocation)</label>
            <input
              type="text"
              placeholder="vd: leverage existing data"
              value={collocation}
              onChange={(e) => setCollocation(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#1E2C52] bg-[#0B1020] px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#38D9F2]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#AAB6CC]">Câu ví dụ thực tế</label>
            <input
              type="text"
              placeholder="vd: Startups must leverage agility..."
              value={exampleSentence}
              onChange={(e) => setExampleSentence(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#1E2C52] bg-[#0B1020] px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#38D9F2]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#1E2C52]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-medium text-[#AAB6CC] hover:text-white cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-[#8057F5] to-[#38D9F2] px-5 py-2 text-xs font-bold text-white hover:opacity-95 transition cursor-pointer"
            >
              Lưu từ vào kho
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
