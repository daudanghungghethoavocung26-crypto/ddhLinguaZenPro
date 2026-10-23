import React, { useState, useMemo } from 'react';
import {
  UploadCloud,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  X,
  Plus,
  RefreshCw,
  BookOpen,
  ArrowRight,
  Filter,
  Check,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { CEFRLevel, Flashcard, LanguageCode } from '../../types/index.ts';

interface SmartBatchIngestionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type IngestionSourceTab = 'paste' | 'file' | 'passage' | 'presets';

export const SmartBatchIngestionModal: React.FC<SmartBatchIngestionModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    selectedLanguage,
    decks,
    flashcards,
    smartUpsertBatchCards,
  } = useApp();

  const [activeTab, setActiveTab] = useState<IngestionSourceTab>('paste');
  const [rawText, setRawText] = useState('');
  const [targetCertificate, setTargetCertificate] = useState('IELTS');
  const [customTopic, setCustomTopic] = useState('');
  const [selectedDeckId, setSelectedDeckId] = useState<string>('auto');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Analysis result
  const [analysisResult, setAnalysisResult] = useState<{
    words: Array<any>;
    detectedTopic: string;
    detectedLevel: CEFRLevel;
    grammarPoints?: Array<{
      title: string;
      pattern: string;
      explanation: string;
      example: string;
    }>;
  } | null>(null);

  const [upsertResult, setUpsertResult] = useState<{
    createdCount: number;
    updatedCount: number;
    totalProcessed: number;
    deckId: string;
  } | null>(null);

  // Check which words are already in user's vault
  const existingWordsSet = useMemo(() => {
    const set = new Set<string>();
    flashcards.forEach((c) => {
      set.add(`${(c.language || 'en').toLowerCase()}:::${c.targetWord.trim().toLowerCase()}`);
    });
    return set;
  }, [flashcards]);

  if (!isOpen) return null;

  // Preset templates
  const presets: Record<LanguageCode, Array<{ label: string; cert: string; topic: string; content: string }>> = {
    en: [
      {
        label: 'IELTS Writing Task 2 - Môi trường & Biến đổi khí hậu',
        cert: 'IELTS',
        topic: 'Môi trường',
        content: `Sustainable development: Phát triển bền vững
Carbon footprint: Dấu chân carbon thải ra môi trường
Degradation: Sự suy thoái, xuống cấp của môi trường
Renewable energy: Năng lượng tái tạo
Mitigate: Làm dịu bớt, giảm nhẹ tác động tiêu cực
Biodiversity: Đa dạng sinh học
Catastrophic: Mang tính thảm họa khôn lường
Ecological equilibrium: Cân bằng sinh thái`,
      },
      {
        label: 'TOEIC 750+ - Hợp đồng & Đàm phán Thương mại',
        cert: 'TOEIC',
        topic: 'Kinh doanh & Thương mại',
        content: `Binding contract: Hợp đồng có giá trị ràng buộc pháp lý
Stipulate: Quy định rõ trong điều khoản
Null and void: Không còn hiệu lực pháp lý
Breach of contract: Vi phạm điều khoản hợp đồng
Arbitration: Trọng tài thương mại phân xử
Obligation: Nghĩa vụ pháp lý phải thực hiện
Compensation: Khoản bồi thường thiệt hại
Counterpart: Bên đối tác tương ứng`,
      },
    ],
    ja: [
      {
        label: 'JLPT N3 - Đời sống & Công sở Nhật Bản',
        cert: 'JLPT N3',
        topic: 'Đời sống công sở',
        content: `遠慮 (えんりょ): Ngại ngần, khách khí
担当 (たんとう): Đảm nhiệm, phụ trách công việc
確認 (かくにん): Xác nhận lại thông tin
締切 (しめきり): Hạn chót, deadline
連絡 (れんらく): Liên lạc, thông báo
相談 (そうだん): Thảo luận, xin ý kiến
手続き (てつづき): Thủ tục giấy tờ
都合 (つごう): Điều kiện, tình trạng thuận tiện`,
      },
    ],
    zh: [
      {
        label: 'HSK 4 - Thương mại & Đàm phán',
        cert: 'HSK 4',
        topic: 'Kinh tế thương mại',
        content: `合同 (hétong): Hợp đồng
谈判 (tánpàn): Đàm phán, thương lượng
投资 (tóuzī): Đầu tư vốn
发展 (fāzhǎn): Phát triển
顺利 (shùnlì): Thuận lợi, suôn sẻ
负责 (fùzé): Chịu trách nhiệm
质量 (zhìliàng): Chất lượng sản phẩm
竞争 (jìngzhēng): Cạnh tranh thị trường`,
      },
    ],
    ko: [
      {
        label: 'TOPIK II - Văn hóa công sở Hàn Quốc',
        cert: 'TOPIK II',
        topic: 'Công sở & Giao tiếp',
        content: `보고서: Bản báo cáo
회의: Cuộc họp
마감: Hạn chót, deadline
협력: Hợp tác, phối hợp
승인: Phê duyệt, chấp thuận
계약: Hợp đồng ký kết`,
      },
    ],
    de: [
      {
        label: 'Goethe B1 - Du lịch & Khách sạn Đức',
        cert: 'Goethe B1',
        topic: 'Du lịch & Dịch vụ',
        content: `die Reservierung: Đặt chỗ trước
die Bestätigung: Giấy xác nhận
die Unterkunft: Chỗ ở, nơi lưu trú
die Verbindung: Chuyến xe kết nối, đường truyền
der Ausflug: Chuyến dã ngoại ngắn`,
      },
    ],
    es: [
      {
        label: 'DELE B1 - Du lịch & Giao tiếp Tây Ban Nha',
        cert: 'DELE B1',
        topic: 'Du lịch & Khám phá',
        content: `el alojamiento: Chỗ nghỉ trọ
el equipaje: Hành lý mang theo
la reserva: Việc đặt chỗ trước
el itinerario: Lịch trình du lịch
el recorrido: Chuyến tham quan`,
      },
    ],
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      if (file.name.endsWith('.json')) {
        try {
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed)) {
            // Convert json array to text format
            const formatted = parsed.map((item: any) => {
              const word = item.targetWord || item.word || item.term || '';
              const meaning = item.meaningVi || item.meaning || item.definition || '';
              return meaning ? `${word}: ${meaning}` : word;
            }).join('\n');
            setRawText(formatted);
          } else if (parsed.words && Array.isArray(parsed.words)) {
            const formatted = parsed.words.map((w: any) => `${w.targetWord || w.word}: ${w.meaningVi || w.meaning}`).join('\n');
            setRawText(formatted);
          } else {
            setRawText(text);
          }
        } catch {
          setRawText(text);
        }
      } else {
        setRawText(text);
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleAnalyze = async () => {
    if (!rawText.trim()) {
      setErrorMsg('Vui lòng nhập hoặc tải file chứa danh sách từ vựng/bài đọc.');
      return;
    }

    setErrorMsg(null);
    setIsAnalyzing(true);
    setUpsertResult(null);

    try {
      const res = await fetch('/api/batch-categorize-words', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawContent: rawText,
          language: selectedLanguage,
          targetCertificate: targetCertificate,
          preferredTopic: customTopic.trim() || undefined,
        }),
      });

      if (!res.ok) {
        throw new Error('Máy chủ phân tích phản hồi lỗi');
      }

      const data = await res.json();
      setAnalysisResult(data);
    } catch (err: any) {
      console.error('Batch analyze error:', err);
      setErrorMsg(err?.message || 'Có lỗi khi phân tích dữ liệu.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleExecuteUpsert = () => {
    if (!analysisResult || !analysisResult.words || analysisResult.words.length === 0) return;

    const chosenDeckId = selectedDeckId === 'auto' ? undefined : selectedDeckId;
    const result = smartUpsertBatchCards(analysisResult.words, {
      targetDeckId: chosenDeckId,
      defaultLanguage: selectedLanguage,
      defaultLevel: analysisResult.detectedLevel || 'B1',
    });

    setUpsertResult(result);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl text-slate-100 space-y-5 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-cyan-600 flex items-center justify-center text-white shadow-lg shadow-emerald-950">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Nạp Từ vựng & Ngữ pháp Đa nguồn
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase font-mono font-bold">
                  AI Auto-Categorizer
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Nhập hàng loạt từ Excel, CSV, JSON hoặc dán bài đọc: Tự động phân loại Chủ đề, Cấp độ và Bổ sung thông minh (Smart Merge)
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

        {/* Upsert Success Banner */}
        {upsertResult && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/40 p-4 space-y-2 animate-fadeIn">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <span>Nạp thành công vào hệ thống!</span>
              </div>
              <button
                onClick={() => {
                  setUpsertResult(null);
                  onClose();
                }}
                className="text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer"
              >
                Hoàn tất & Học ngay
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 text-xs font-mono">
              <div className="rounded-xl bg-slate-900/80 p-2.5 border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-sans">Từ mới bổ sung</span>
                <span className="text-base font-bold text-emerald-400">+{upsertResult.createdCount} từ</span>
              </div>
              <div className="rounded-xl bg-slate-900/80 p-2.5 border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-sans">Từ cũ làm giàu</span>
                <span className="text-base font-bold text-amber-400">+{upsertResult.updatedCount} từ</span>
              </div>
              <div className="rounded-xl bg-slate-900/80 p-2.5 border border-slate-800">
                <span className="text-slate-400 block text-[10px] uppercase font-sans">Tổng xử lý</span>
                <span className="text-base font-bold text-cyan-400">{upsertResult.totalProcessed} từ</span>
              </div>
            </div>
          </div>
        )}

        {/* Source Tabs */}
        {!analysisResult && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-slate-950 border border-slate-800">
              <button
                onClick={() => setActiveTab('paste')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === 'paste'
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                <span>Dán danh sách từ thô</span>
              </button>

              <button
                onClick={() => setActiveTab('file')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === 'file'
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UploadCloud className="w-3.5 h-3.5 text-cyan-400" />
                <span>Tải file (CSV, TXT, JSON)</span>
              </button>

              <button
                onClick={() => setActiveTab('passage')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === 'passage'
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                <span>Bóc tách từ bài đọc / Đề thi</span>
              </button>

              <button
                onClick={() => setActiveTab('presets')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === 'presets'
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>Mẫu đề thi chuẩn có sẵn</span>
              </button>
            </div>

            {/* Config selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 font-semibold uppercase block mb-1">
                  Chứng chỉ mục tiêu
                </label>
                <select
                  value={targetCertificate}
                  onChange={(e) => setTargetCertificate(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer font-medium"
                >
                  <option value="IELTS">IELTS (Academic / General)</option>
                  <option value="TOEIC">TOEIC (Listening & Reading)</option>
                  <option value="JLPT">JLPT (N5 - N1)</option>
                  <option value="HSK">HSK (Cấp 1 - 6)</option>
                  <option value="TOPIK">TOPIK (Cấp 1 - 6)</option>
                  <option value="Goethe">Goethe / TestDaF (A1 - C1)</option>
                  <option value="Giao tiếp">Giao tiếp thực chiến đời sống</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-semibold uppercase block mb-1">
                  Chủ đề mong muốn (Tùy chọn)
                </label>
                <input
                  type="text"
                  placeholder="VD: Kinh tế, Môi trường, Y tế..."
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-semibold uppercase block mb-1">
                  Gom vào Bộ thẻ (Deck)
                </label>
                <select
                  value={selectedDeckId}
                  onChange={(e) => setSelectedDeckId(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer font-medium"
                >
                  <option value="auto">✨ AI tự tạo bộ thẻ theo chủ đề mới</option>
                  {decks
                    .filter((d) => d.language === selectedLanguage)
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.title} ({d.level})
                      </option>
                    ))}
                </select>
              </div>
            </div>

            {/* Tab 1: Paste Text */}
            {activeTab === 'paste' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Dán danh sách từ vựng (mỗi từ một dòng, hoặc <code>từ: nghĩa</code>, hoặc chỉ danh sách từ tiếng nước ngoài):</span>
                  <span className="font-mono text-[11px] text-slate-500">{rawText.split('\n').filter(Boolean).length} dòng</span>
                </div>
                <textarea
                  rows={6}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder={`Ví dụ:\nsustainable: bền vững\nmitigate: giảm nhẹ\nbiodiversity: đa dạng sinh học\ncatastrophic: thảm họa\n...`}
                  className="w-full rounded-2xl border border-slate-800 bg-slate-950 p-3.5 text-xs text-white font-mono placeholder-slate-600 focus:outline-none focus:border-emerald-500 leading-relaxed"
                />
              </div>
            )}

            {/* Tab 2: File Upload */}
            {activeTab === 'file' && (
              <div className="space-y-3">
                <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-800 bg-slate-950/60 p-6 hover:border-emerald-500/50 hover:bg-slate-950 transition cursor-pointer">
                  <UploadCloud className="w-8 h-8 text-cyan-400 mb-2" />
                  <span className="text-xs font-bold text-white">Chọn hoặc kéo thả file vào đây</span>
                  <span className="text-[11px] text-slate-400 mt-0.5">
                    Hỗ trợ file CSV, TXT hoặc JSON (tối đa 5MB)
                  </span>
                  <input
                    type="file"
                    accept=".csv,.txt,.tsv,.json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                {rawText && (
                  <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs text-slate-300 font-mono max-h-32 overflow-y-auto">
                    <span className="text-[10px] text-emerald-400 block font-sans font-bold uppercase mb-1">
                      Nội dung đã nạp vào bộ đệm:
                    </span>
                    {rawText.slice(0, 500)}...
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Reading Passage */}
            {activeTab === 'passage' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Dán bài báo khoa học, email công việc, hoặc bài đọc IELTS/TOEIC/JLPT:</span>
                  <span className="text-indigo-400 text-[11px] font-bold">AI sẽ tự động trích lọc từ vựng & ngữ pháp cốt lõi</span>
                </div>
                <textarea
                  rows={6}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="Dán đoạn văn bản bài đọc tại đây... AI sẽ bóc tách 10-20 từ vựng đắt giá nhất theo khung CEFR và phân tích các cấu trúc ngữ pháp then chốt."
                  className="w-full rounded-2xl border border-slate-800 bg-slate-950 p-3.5 text-xs text-white font-sans placeholder-slate-600 focus:outline-none focus:border-emerald-500 leading-relaxed"
                />
              </div>
            )}

            {/* Tab 4: Presets */}
            {activeTab === 'presets' && (
              <div className="space-y-2">
                <span className="text-xs text-slate-400 block mb-1">
                  Chọn mẫu đề thi chuẩn hóa đã được kiểm duyệt:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(presets[selectedLanguage] || presets.en).map((p, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setRawText(p.content);
                        setTargetCertificate(p.cert);
                        setCustomTopic(p.topic);
                        setActiveTab('paste');
                      }}
                      className="text-left rounded-2xl border border-slate-800 bg-slate-950/70 p-3 hover:border-emerald-500/50 hover:bg-slate-950 transition cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">{p.label}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-mono">
                          {p.cert}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate">
                        Chủ đề: {p.topic}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Error Message */}
            {errorMsg && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Analyze Action */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <div className="text-xs text-slate-400">
                AI sẽ tự động dò tìm phiên âm IPA, dịch nghĩa chuẩn, bổ sung ví dụ song ngữ và đánh dấu từ trùng lặp.
              </div>
              <button
                disabled={isAnalyzing || !rawText.trim()}
                onClick={handleAnalyze}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 disabled:opacity-40 text-xs font-bold text-white shadow-lg shadow-emerald-950 transition cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>AI đang phân tích & chuẩn hóa...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>AI Phân tích & Chuẩn hóa ngay</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Preview & Confirmation View */}
        {analysisResult && !upsertResult && (
          <div className="space-y-4 animate-fadeIn">
            {/* Summary card */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block">
                  Kết quả phân tích tự động
                </span>
                <h3 className="text-sm font-bold text-white mt-0.5">
                  Chủ đề: <span className="text-emerald-300">{analysisResult.detectedTopic}</span> • Cấp độ dự kiến: <span className="font-mono text-cyan-300">{analysisResult.detectedLevel}</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Đã chuẩn hóa <b>{analysisResult.words.length} từ vựng</b>. Các từ đã tồn tại sẽ được làm giàu thêm ví dụ; từ mới sẽ được bổ sung vào bộ thẻ!
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setAnalysisResult(null)}
                  className="px-3 py-1.5 rounded-xl border border-slate-800 text-xs font-medium text-slate-400 hover:text-white transition cursor-pointer"
                >
                  Sửa lại nguồn
                </button>
                <button
                  onClick={handleExecuteUpsert}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-lg shadow-emerald-950 transition cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Xác nhận Nạp vào Hệ thống (Smart Upsert)</span>
                </button>
              </div>
            </div>

            {/* Extracted Grammar points if any */}
            {analysisResult.grammarPoints && analysisResult.grammarPoints.length > 0 && (
              <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-3.5 space-y-2">
                <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Điểm ngữ pháp then chốt được bóc tách từ tài liệu
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  {analysisResult.grammarPoints.map((gp, i) => (
                    <div key={i} className="rounded-xl bg-slate-900/90 p-2.5 border border-slate-800 space-y-1">
                      <div className="font-bold text-white">{gp.title}</div>
                      <div className="text-[11px] font-mono text-cyan-300 bg-slate-950 px-2 py-0.5 rounded">
                        {gp.pattern}
                      </div>
                      <p className="text-[11px] text-slate-300">{gp.explanation}</p>
                      <p className="text-[11px] text-slate-400 italic">"{gp.example}"</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Word Preview Table */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden max-h-80 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/90 text-slate-400 text-[10px] uppercase font-mono sticky top-0 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Trạng thái</th>
                    <th className="py-2.5 px-3">Từ vựng & Phiên âm</th>
                    <th className="py-2.5 px-3">Từ loại</th>
                    <th className="py-2.5 px-3">Nghĩa tiếng Việt</th>
                    <th className="py-2.5 px-3">Ví dụ & Ngữ cảnh</th>
                    <th className="py-2.5 px-3">CEFR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans text-slate-200">
                  {analysisResult.words.map((item, idx) => {
                    const isExisting = existingWordsSet.has(
                      `${(selectedLanguage || 'en').toLowerCase()}:::${item.targetWord.trim().toLowerCase()}`
                    );

                    return (
                      <tr key={idx} className="hover:bg-slate-900/40 transition">
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {isExisting ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                              Đã có (Bổ sung)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              Từ mới (+)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-white block">{item.targetWord}</span>
                          <span className="text-[11px] font-mono text-emerald-400">{item.phonetic}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded">
                            {item.partOfSpeech}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-300">
                          {item.meaningVi}
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-slate-400 max-w-xs">
                          <div className="truncate text-slate-300">{item.exampleSentence}</div>
                          {item.collocation && (
                            <div className="text-[10px] text-indigo-400 truncate">
                              Collocation: {item.collocation}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-cyan-400">
                          {item.level}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
