import React, { useState } from 'react';
import {
  Sparkles,
  BookOpen,
  Layers,
  X,
  RefreshCw,
  Check,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  ArrowRight,
  Flame,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { CEFRLevel, LanguageCode } from '../../types/index.ts';

interface AIDeckGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AIDeckGeneratorModal: React.FC<AIDeckGeneratorModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    selectedLanguage,
    createDeck,
    smartUpsertBatchCards,
    setActiveTab,
  } = useApp();

  const [topicPrompt, setTopicPrompt] = useState('');
  const [level, setLevel] = useState<CEFRLevel>('B2');
  const [targetCertificate, setTargetCertificate] = useState('IELTS');
  const [cardsCount, setCardsCount] = useState<number>(12);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [generatedData, setGeneratedData] = useState<{
    deckTitle: string;
    deckDescription: string;
    level: CEFRLevel;
    certificate: string;
    iconName: string;
    cards: Array<any>;
    grammarNotes: Array<{
      title: string;
      pattern: string;
      explanation: string;
      examples: string[];
      commonMistakes: string;
    }>;
  } | null>(null);

  const [isSaved, setIsSaved] = useState(false);

  if (!isOpen) return null;

  const quickIdeas = [
    'IELTS Speaking Part 2: Thành phố bền vững & Giao thông xanh',
    'TOEIC 800+: Hợp đồng, Đấu thầu & Thương thảo Quốc tế',
    'JLPT N2: Ngữ pháp Shinkansen & Thành ngữ công sở',
    'HSK 5: Đầu tư mạo hiểm, Thương mại điện tử',
    'TOPIK II: Phỏng vấn xin việc & Văn hóa doanh nghiệp',
    'Goethe B2: Môi trường & Năng lượng tái tạo ở Đức',
  ];

  const handleGenerate = async () => {
    if (!topicPrompt.trim()) {
      setErrorMsg('Vui lòng nhập chủ đề bạn muốn AI thiết kế giáo trình.');
      return;
    }

    setErrorMsg(null);
    setIsGenerating(true);
    setIsSaved(false);

    try {
      const res = await fetch('/api/generate-deck-grammar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicOrText: topicPrompt,
          language: selectedLanguage,
          level,
          targetCertificate,
          cardsCount,
        }),
      });

      if (!res.ok) {
        throw new Error('Không thể kết nối đến AI generator');
      }

      const data = await res.json();
      setGeneratedData(data);
    } catch (err: any) {
      console.error('Deck generation error:', err);
      setErrorMsg(err?.message || 'Có lỗi khi tạo giáo trình.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveDeck = () => {
    if (!generatedData) return;

    // 1. Create the new deck
    const newDeck = createDeck({
      title: generatedData.deckTitle,
      description: generatedData.deckDescription,
      language: selectedLanguage,
      level: generatedData.level || level,
      iconName: generatedData.iconName || 'Sparkles',
      isMandatory: true, // Mark as recommended syllabus
    });

    // 2. Upsert cards into this deck
    smartUpsertBatchCards(generatedData.cards, {
      targetDeckId: newDeck.id,
      defaultLanguage: selectedLanguage,
      defaultLevel: generatedData.level || level,
    });

    setIsSaved(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl text-slate-100 space-y-5 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-950">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Bộ sinh Thẻ Từ vựng & Ngữ pháp Chuyên sâu
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-mono font-bold uppercase">
                  AI Generator
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Nhập bất kỳ chủ đề hoặc tình huống thực tế: AI tự động đóng gói Bộ thẻ chuẩn CEFR kèm công thức ngữ pháp và lỗi sai cần tránh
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

        {/* Saved Success Notification */}
        {isSaved && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/40 p-4 space-y-2 animate-fadeIn">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <span>Đã lưu thành công vào Bộ thẻ chính thức của bạn!</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onClose();
                    setActiveTab('srs');
                  }}
                  className="text-xs font-bold px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer flex items-center gap-1.5"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Bắt đầu ôn tập SRS ngay</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Generation Input Section */}
        {!generatedData && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white uppercase tracking-wider block">
                Chủ đề hoặc Yêu cầu kiến thức bạn muốn học
              </label>
              <textarea
                rows={3}
                value={topicPrompt}
                onChange={(e) => setTopicPrompt(e.target.value)}
                placeholder="VD: Chuyên đề IELTS Speaking Part 2 về Môi trường & Năng lượng xanh, kèm ngữ pháp câu điều kiện hỗn hợp..."
                className="w-full rounded-2xl border border-slate-800 bg-slate-950 p-3.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-purple-500 leading-relaxed font-sans"
              />
            </div>

            {/* Quick Inspiration chips */}
            <div className="space-y-1">
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Lightbulb className="w-3 h-3 text-amber-400" />
                <span>Gợi ý chủ đề thịnh hành:</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {quickIdeas.map((idea, idx) => (
                  <button
                    key={idx}
                    onClick={() => setTopicPrompt(idea)}
                    className="text-[11px] px-2.5 py-1 rounded-xl bg-slate-950 hover:bg-purple-950/40 text-slate-300 hover:text-purple-300 border border-slate-800 hover:border-purple-500/40 transition cursor-pointer text-left"
                  >
                    + {idea}
                  </button>
                ))}
              </div>
            </div>

            {/* Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div>
                <label className="text-[11px] text-slate-400 font-semibold uppercase block mb-1">
                  Cấp độ CEFR
                </label>
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value as CEFRLevel)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500 cursor-pointer font-medium"
                >
                  <option value="A1">A1 (Căn bản - Mới bắt đầu)</option>
                  <option value="A2">A2 (Sơ cấp - Giao tiếp đơn giản)</option>
                  <option value="B1">B1 (Trung cấp - Giao tiếp hàng ngày)</option>
                  <option value="B2">B2 (Trung cao - Học thuật & Công sở)</option>
                  <option value="C1">C1 (Cao cấp - Band điểm cao/Thành thạo)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-semibold uppercase block mb-1">
                  Chứng chỉ mục tiêu
                </label>
                <select
                  value={targetCertificate}
                  onChange={(e) => setTargetCertificate(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500 cursor-pointer font-medium"
                >
                  <option value="IELTS">IELTS</option>
                  <option value="TOEIC">TOEIC</option>
                  <option value="JLPT">JLPT (Nhật Bản)</option>
                  <option value="HSK">HSK (Trung Quốc)</option>
                  <option value="TOPIK">TOPIK (Hàn Quốc)</option>
                  <option value="Goethe">Goethe (Đức)</option>
                  <option value="Thực chiến">Giao tiếp phản xạ</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-semibold uppercase block mb-1">
                  Số lượng thẻ từ vựng
                </label>
                <select
                  value={cardsCount}
                  onChange={(e) => setCardsCount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500 cursor-pointer font-medium"
                >
                  <option value={8}>8 từ (Học nhanh 10 phút)</option>
                  <option value={12}>12 từ (Tiêu chuẩn 1 buổi)</option>
                  <option value={18}>18 từ (Chuyên sâu)</option>
                  <option value={24}>24 từ (Bộ từ toàn diện)</option>
                </select>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <span className="text-xs text-slate-400">
                Gia sư AI sẽ biên soạn ngữ pháp và từ vựng sát với đề thi quốc tế thực tế.
              </span>
              <button
                disabled={isGenerating || !topicPrompt.trim()}
                onClick={handleGenerate}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-40 text-xs font-bold text-white shadow-lg shadow-purple-950 transition cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>AI đang biên soạn giáo trình...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Sinh bộ thẻ & Ngữ pháp ngay</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Generated Deck Review */}
        {generatedData && (
          <div className="space-y-4 animate-fadeIn">
            {/* Header summary */}
            <div className="rounded-2xl border border-purple-500/30 bg-purple-950/20 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-mono font-bold">
                    {generatedData.certificate} • {generatedData.level}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    {generatedData.cards.length} Flashcards
                  </span>
                </div>
                <h3 className="text-base font-bold text-white mt-1">
                  {generatedData.deckTitle}
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {generatedData.deckDescription}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setGeneratedData(null)}
                  className="px-3 py-1.5 rounded-xl border border-slate-800 text-xs font-medium text-slate-400 hover:text-white transition cursor-pointer"
                >
                  Tạo chủ đề khác
                </button>
                {!isSaved && (
                  <button
                    onClick={handleSaveDeck}
                    className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-lg shadow-purple-950 transition cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Lưu vào Bộ thẻ & Học ngay</span>
                  </button>
                )}
              </div>
            </div>

            {/* Grammar Points Section */}
            {generatedData.grammarNotes && generatedData.grammarNotes.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  Cấu trúc Ngữ pháp then chốt cho chủ đề này:
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {generatedData.grammarNotes.map((gn, i) => (
                    <div key={i} className="rounded-2xl border border-slate-800 bg-slate-950 p-3.5 space-y-2">
                      <div className="font-bold text-white flex items-center justify-between">
                        <span>{gn.title}</span>
                      </div>
                      <div className="font-mono text-cyan-300 bg-slate-900/90 p-2 rounded-xl border border-slate-800/80">
                        {gn.pattern}
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        {gn.explanation}
                      </p>
                      {gn.examples && (
                        <div className="space-y-0.5 pt-1 border-t border-slate-900">
                          {gn.examples.map((ex, exIdx) => (
                            <p key={exIdx} className="text-[11px] text-emerald-400 italic">
                              • {ex}
                            </p>
                          ))}
                        </div>
                      )}
                      {gn.commonMistakes && (
                        <div className="rounded-lg bg-rose-950/30 p-2 border border-rose-500/20 text-[11px] text-rose-300">
                          <span className="font-bold">Lỗi thường gặp:</span> {gn.commonMistakes}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Flashcards Preview */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-purple-400" />
                Danh sách Flashcards biên soạn ({generatedData.cards.length} thẻ):
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                {generatedData.cards.map((c, i) => (
                  <div key={i} className="rounded-2xl border border-slate-800 bg-slate-950 p-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{c.targetWord}</span>
                        <span className="font-mono text-[11px] text-emerald-400">{c.phonetic}</span>
                      </div>
                      <span className="text-[10px] font-mono text-purple-300 bg-purple-950/60 px-1.5 py-0.2 rounded border border-purple-500/20">
                        {c.partOfSpeech}
                      </span>
                    </div>
                    <p className="font-medium text-slate-200">{c.meaningVi}</p>
                    {c.exampleSentence && (
                      <p className="text-[11px] text-slate-400 italic">"{c.exampleSentence}"</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
