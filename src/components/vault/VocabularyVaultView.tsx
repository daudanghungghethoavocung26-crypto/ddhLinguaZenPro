import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Layers,
  Mic,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  UploadCloud,
  Volume2,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { CEFRLevel, Flashcard } from '../../types/index.ts';
import { speakText } from '../../utils/speech.ts';
import { calculateRetentionRate } from '../../utils/srsEngine.ts';
import { SmartBatchIngestionModal } from './SmartBatchIngestionModal.tsx';
import { AIDeckGeneratorModal } from './AIDeckGeneratorModal.tsx';
import { AIPronunciationCoachModal } from './AIPronunciationCoachModal.tsx';
import { AnkiExportGuideModal } from './AnkiExportGuideModal.tsx';

type VaultFilter = 'all' | 'mandatory' | 'mastered' | 'learning';

export const VocabularyVaultView: React.FC = () => {
  const {
    flashcards,
    decks,
    selectedLanguage,
    markCardMastered,
    toggleCardMandatory,
    setActiveTab,
  } = useApp();

  const [activeFilter, setActiveFilter] = useState<VaultFilter>('mandatory');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [selectedDeckFilter, setSelectedDeckFilter] = useState<string>('all');

  // Modal states
  const [isBatchIngestOpen, setIsBatchIngestOpen] = useState(false);
  const [isAIDeckGenOpen, setIsAIDeckGenOpen] = useState(false);
  const [isPronunciationOpen, setIsPronunciationOpen] = useState(false);
  const [isAnkiModalOpen, setIsAnkiModalOpen] = useState(false);
  const [selectedCardForCoach, setSelectedCardForCoach] = useState<Flashcard | null>(null);

  const currentCards = useMemo(() => {
    return flashcards.filter((c) => c.language === selectedLanguage);
  }, [flashcards, selectedLanguage]);

  const filteredCards = useMemo(() => {
    return currentCards.filter((card) => {
      const query = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !query ||
        card.targetWord.toLowerCase().includes(query) ||
        card.meaningVi.toLowerCase().includes(query) ||
        card.collocation?.toLowerCase().includes(query) ||
        card.exampleSentence?.toLowerCase().includes(query);

      if (!matchesQuery) return false;

      if (activeFilter === 'mandatory') {
        const parentDeck = decks.find((d) => d.id === card.deckId);
        if (!card.isMandatory && !parentDeck?.isMandatory) return false;
      } else if (activeFilter === 'mastered') {
        if (card.srs.state !== 'mastered' && card.srs.intervalDays < 14) return false;
      } else if (activeFilter === 'learning') {
        if (card.srs.state === 'mastered' || card.srs.intervalDays >= 14) return false;
      }

      if (selectedLevel !== 'all' && card.level !== selectedLevel) return false;
      if (selectedDeckFilter !== 'all' && card.deckId !== selectedDeckFilter) return false;

      return true;
    });
  }, [currentCards, searchQuery, activeFilter, selectedLevel, selectedDeckFilter, decks]);

  const totalCount = currentCards.length;
  const mandatoryCount = currentCards.filter((c) => {
    const parentDeck = decks.find((d) => d.id === c.deckId);
    return Boolean(c.isMandatory || parentDeck?.isMandatory);
  }).length;
  const masteredCount = currentCards.filter((c) => c.srs.state === 'mastered' || c.srs.intervalDays >= 14).length;
  const retentionScore = calculateRetentionRate(currentCards);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Sleek Header & Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-2xl border border-[#1E2C52] bg-gradient-to-b from-[#121B33] to-[#0B1020] p-3.5 shadow-md">
          <span className="text-[10px] text-[#AAB6CC] font-bold uppercase tracking-wider">Tổng kho từ</span>
          <span className="text-xl font-black text-[#F7F8FF] font-mono block mt-0.5">{totalCount} từ</span>
        </div>

        <div className="rounded-2xl border border-[#FFC857]/30 bg-gradient-to-b from-[#121B33] to-[#0B1020] p-3.5 shadow-md">
          <span className="text-[10px] text-[#FFC857] font-bold uppercase tracking-wider flex items-center gap-1">
            <Star className="w-3 h-3 fill-[#FFC857] text-[#FFC857]" />
            <span>Bộ từ phải học</span>
          </span>
          <span className="text-xl font-black text-[#FFC857] font-mono block mt-0.5">{mandatoryCount} từ</span>
        </div>

        <div className="rounded-2xl border border-[#21C995]/30 bg-gradient-to-b from-[#121B33] to-[#0B1020] p-3.5 shadow-md">
          <span className="text-[10px] text-[#21C995] font-bold uppercase tracking-wider flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-[#21C995]" />
            <span>Đã làm chủ</span>
          </span>
          <span className="text-xl font-black text-[#21C995] font-mono block mt-0.5">{masteredCount} từ</span>
        </div>

        <div className="rounded-2xl border border-[#38D9F2]/30 bg-gradient-to-b from-[#121B33] to-[#0B1020] p-3.5 shadow-md">
          <span className="text-[10px] text-[#38D9F2] font-bold uppercase tracking-wider">Độ bền trí nhớ</span>
          <span className="text-xl font-black text-[#38D9F2] font-mono block mt-0.5">{retentionScore}%</span>
        </div>
      </div>

      {/* 4 Supercharged AI & Multi-Source Action Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          onClick={() => setIsBatchIngestOpen(true)}
          className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-gradient-to-r from-[#8057F5] to-[#38D9F2] hover:opacity-95 text-white font-bold text-xs shadow-lg shadow-[#8057F5]/25 transition cursor-pointer"
        >
          <UploadCloud className="w-4 h-4 shrink-0" />
          <span className="truncate">Nạp từ đa nguồn (Excel/Bài)</span>
        </button>

        <button
          onClick={() => setIsAIDeckGenOpen(true)}
          className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-gradient-to-r from-[#8057F5] to-[#6366F1] hover:opacity-95 text-white font-bold text-xs shadow-lg shadow-[#8057F5]/25 transition cursor-pointer"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span className="truncate">AI Sinh bộ thẻ & Ngữ pháp</span>
        </button>

        <button
          onClick={() => {
            setSelectedCardForCoach(null);
            setIsPronunciationOpen(true);
          }}
          className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-gradient-to-r from-[#FF7A90] to-[#FFC857] hover:opacity-95 text-[#0B1020] font-black text-xs shadow-lg shadow-[#FF7A90]/25 transition cursor-pointer"
        >
          <Mic className="w-4 h-4 shrink-0" />
          <span className="truncate">Luyện phát âm & Khẩu hình</span>
        </button>

        <button
          onClick={() => setIsAnkiModalOpen(true)}
          className="flex items-center justify-center gap-2 p-3 rounded-2xl bg-[#121B33] hover:bg-[#172242] border border-[#38D9F2]/40 hover:border-[#38D9F2] text-[#38D9F2] font-bold text-xs transition cursor-pointer shadow-sm"
        >
          <Download className="w-4 h-4 shrink-0 text-[#38D9F2]" />
          <span className="truncate">Xuất file Anki (.csv)</span>
        </button>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="rounded-3xl border border-[#1E2C52] bg-[#121B33]/90 p-4 space-y-3 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Quick Category Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveFilter('mandatory')}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeFilter === 'mandatory'
                  ? 'bg-[#FFC857]/20 text-[#FFC857] border border-[#FFC857]/40 shadow-sm'
                  : 'text-[#AAB6CC] hover:text-[#F7F8FF]'
              }`}
            >
              <Star className="w-3.5 h-3.5 fill-[#FFC857] text-[#FFC857]" />
              <span>Phải học ({mandatoryCount})</span>
            </button>

            <button
              onClick={() => setActiveFilter('mastered')}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeFilter === 'mastered'
                  ? 'bg-[#21C995]/20 text-[#21C995] border border-[#21C995]/40 shadow-sm'
                  : 'text-[#AAB6CC] hover:text-[#F7F8FF]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#21C995]" />
              <span>Đã học ({masteredCount})</span>
            </button>

            <button
              onClick={() => setActiveFilter('learning')}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeFilter === 'learning'
                  ? 'bg-[#38D9F2]/20 text-[#38D9F2] border border-[#38D9F2]/40 shadow-sm'
                  : 'text-[#AAB6CC] hover:text-[#F7F8FF]'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#38D9F2]" />
              <span>Đang ôn ({totalCount - masteredCount})</span>
            </button>

            <button
              onClick={() => setActiveFilter('all')}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeFilter === 'all'
                  ? 'bg-[#1E2C52] text-[#F7F8FF] border border-[#38D9F2]/30 shadow-sm'
                  : 'text-[#AAB6CC] hover:text-[#F7F8FF]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Tất cả</span>
            </button>
          </div>

          <button
            onClick={() => setActiveTab('srs')}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8057F5] to-[#38D9F2] px-3.5 py-1.5 text-xs font-bold text-white transition hover:opacity-95 cursor-pointer shadow-md shadow-[#8057F5]/25"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Ôn tập ngay</span>
          </button>
        </div>

        {/* Inputs */}
        <div className="flex flex-col sm:flex-row items-center gap-2">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7483A3]" />
            <input
              type="text"
              placeholder="Tìm kiếm từ vựng, ý nghĩa, collocation hoặc câu ví dụ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-2xl border border-[#1E2C52] bg-[#0B1020] pl-10 pr-4 py-2 text-xs text-[#F7F8FF] placeholder-[#7483A3] focus:outline-none focus:border-[#38D9F2] font-sans"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              aria-label="Cấp độ CEFR"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="rounded-2xl border border-[#1E2C52] bg-[#0B1020] px-3 py-2 text-xs font-semibold text-[#AAB6CC] focus:outline-none focus:border-[#38D9F2] cursor-pointer"
            >
              <option value="all">Mọi cấp độ</option>
              <option value="A1">A1</option>
              <option value="A2">A2</option>
              <option value="B1">B1</option>
              <option value="B2">B2</option>
              <option value="C1">C1</option>
            </select>

            <select
              aria-label="Lọc theo bộ từ"
              value={selectedDeckFilter}
              onChange={(e) => setSelectedDeckFilter(e.target.value)}
              className="rounded-2xl border border-[#1E2C52] bg-[#0B1020] px-3 py-2 text-xs font-semibold text-[#AAB6CC] focus:outline-none focus:border-[#38D9F2] cursor-pointer"
            >
              <option value="all">Tất cả bộ từ ({decks.filter((d) => d.language === selectedLanguage).length})</option>
              {decks
                .filter((d) => d.language === selectedLanguage)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.parentFolder && d.parentFolder !== 'root' ? `📁 ${d.parentFolder} / ` : ''}
                    {d.isMandatory ? '★ ' : ''}
                    {d.title}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {/* Cards List */}
      <div className="space-y-3">
        {filteredCards.length > 0 ? (
          filteredCards.map((card) => {
            const isMastered = card.srs.state === 'mastered' || card.srs.intervalDays >= 14;
            const parentDeck = decks.find((d) => d.id === card.deckId);
            const isMandatory = Boolean(card.isMandatory || parentDeck?.isMandatory);

            return (
              <div
                key={card.id}
                className="rounded-3xl border border-[#1E2C52] bg-gradient-to-b from-[#121B33] to-[#0B1020] p-4 sm:p-5 hover:border-[#38D9F2]/50 transition-all duration-200 space-y-3 shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={() => speakText(card.targetWord, selectedLanguage)}
                      className="rounded-2xl bg-[#38D9F2]/10 p-2 text-[#38D9F2] hover:bg-[#38D9F2]/25 border border-[#38D9F2]/30 transition cursor-pointer"
                      title="Nghe phát âm chuẩn"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => {
                        setSelectedCardForCoach(card);
                        setIsPronunciationOpen(true);
                      }}
                      className="rounded-2xl bg-[#FF7A90]/10 p-2 text-[#FF7A90] hover:bg-[#FF7A90]/25 border border-[#FF7A90]/30 transition cursor-pointer"
                      title="Luyện nói & Chấm khẩu hình AI"
                    >
                      <Mic className="w-4 h-4" />
                    </button>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base sm:text-lg font-black text-white font-sans">
                          {card.targetWord}
                        </span>
                        <span className="font-mono text-xs text-[#38D9F2] font-semibold">
                          {card.phonetic}
                        </span>
                        <span className="rounded-md bg-[#0B1020] border border-[#1E2C52] px-2 py-0.5 text-[9px] font-mono text-[#AAB6CC] uppercase">
                          {card.partOfSpeech}
                        </span>
                        <span className="rounded-md bg-[#0B1020] border border-[#1E2C52] px-2 py-0.5 text-[9px] font-mono font-bold text-[#F7F8FF]">
                          {card.level}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#F7F8FF] mt-0.5">
                        {card.meaningVi}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleCardMandatory(card.id)}
                      className={`flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold border transition cursor-pointer ${
                        isMandatory
                          ? 'bg-[#FFC857]/20 text-[#FFC857] border-[#FFC857]/40 shadow-sm'
                          : 'bg-[#0B1020] text-[#7483A3] border-[#1E2C52] hover:text-[#AAB6CC]'
                      }`}
                      title={isMandatory ? 'Bỏ bắt buộc' : 'Đánh dấu bắt buộc'}
                    >
                      <Star className={`w-3.5 h-3.5 ${isMandatory ? 'fill-[#FFC857] text-[#FFC857]' : ''}`} />
                      <span className="hidden sm:inline">{isMandatory ? 'Phải học' : 'Tùy chọn'}</span>
                    </button>

                    <button
                      onClick={() => markCardMastered(card.id, !isMastered)}
                      className={`flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold border transition cursor-pointer ${
                        isMastered
                          ? 'bg-[#21C995]/20 text-[#21C995] border-[#21C995]/40 shadow-sm'
                          : 'bg-[#0B1020] text-[#AAB6CC] border-[#1E2C52] hover:text-white'
                      }`}
                      title={isMastered ? 'Chuyển về đang học' : 'Đánh dấu đã làm chủ'}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#21C995]" />
                      <span className="hidden sm:inline">{isMastered ? 'Đã làm chủ' : 'Chưa thuộc'}</span>
                    </button>
                  </div>
                </div>

                {/* Details */}
                {(card.collocation || card.nuanceNote) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs pt-1">
                    {card.collocation && (
                      <div className="rounded-2xl bg-[#0B1020] p-2.5 border border-[#1E2C52]">
                        <span className="text-[10px] text-[#38D9F2] font-bold uppercase tracking-wider block">
                          Cụm từ tự nhiên:
                        </span>
                        <span className="text-slate-200 mt-0.5 block font-medium">{card.collocation}</span>
                      </div>
                    )}
                    {card.nuanceNote && (
                      <div className="rounded-2xl bg-[#8057F5]/10 p-2.5 border border-[#8057F5]/30">
                        <span className="text-[10px] text-[#8057F5] font-bold uppercase tracking-wider block flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          <span>Sắc thái:</span>
                        </span>
                        <span className="text-[#F7F8FF] mt-0.5 block leading-relaxed">{card.nuanceNote}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Example */}
                {card.exampleSentence && (
                  <p className="text-xs text-[#AAB6CC] italic pt-0.5">
                    "{card.exampleSentence}"
                  </p>
                )}

                {/* Deck & Folder Path Badge */}
                <div className="flex items-center justify-between text-[10px] text-[#7483A3] pt-1.5 border-t border-[#1E2C52]/50">
                  <span className="flex items-center gap-1.5 font-medium">
                    <span
                      className="w-2 h-2 rounded-full inline-block shrink-0 shadow-sm"
                      style={{ backgroundColor: parentDeck?.color || '#8057F5' }}
                    />
                    <span className="truncate">
                      {parentDeck?.parentFolder && parentDeck.parentFolder !== 'root'
                        ? `📁 ${parentDeck.parentFolder} / `
                        : ''}
                      {parentDeck?.title || 'Bộ từ tự do'}
                    </span>
                  </span>
                  <span className="font-mono text-[9px] text-[#AAB6CC] shrink-0">
                    Lặp: {card.srs?.repetition || 0} · Chu kỳ: {card.srs?.intervalDays || 1} ngày
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="rounded-3xl border border-[#1E2C52] bg-[#121B33]/60 p-8 text-center text-xs text-[#AAB6CC]">
            Không tìm thấy từ vựng nào khớp với bộ lọc tìm kiếm.
          </div>
        )}
      </div>

      {/* 4 Supercharged Modals */}
      <SmartBatchIngestionModal
        isOpen={isBatchIngestOpen}
        onClose={() => setIsBatchIngestOpen(false)}
      />

      <AIDeckGeneratorModal
        isOpen={isAIDeckGenOpen}
        onClose={() => setIsAIDeckGenOpen(false)}
      />

      <AIPronunciationCoachModal
        isOpen={isPronunciationOpen}
        onClose={() => setIsPronunciationOpen(false)}
        initialCard={selectedCardForCoach}
      />

      <AnkiExportGuideModal
        isOpen={isAnkiModalOpen}
        onClose={() => setIsAnkiModalOpen(false)}
      />
    </div>
  );
};
