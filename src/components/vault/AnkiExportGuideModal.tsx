import React from 'react';
import { Download, HelpCircle, X, Check, ExternalLink, Smartphone, Laptop, FileText } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { Flashcard } from '../../types/index.ts';

interface AnkiExportGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  cardsToExport?: Flashcard[];
  deckTitle?: string;
}

export const AnkiExportGuideModal: React.FC<AnkiExportGuideModalProps> = ({
  isOpen,
  onClose,
  cardsToExport,
  deckTitle,
}) => {
  const { exportAnkiCSV, flashcards, selectedLanguage } = useApp();

  if (!isOpen) return null;

  const currentDeckCards = cardsToExport || flashcards.filter((c) => c.language === selectedLanguage);
  const count = currentDeckCards.length;

  const handleDownload = () => {
    exportAnkiCSV(currentDeckCards, deckTitle || `DauLanguage-${selectedLanguage.toUpperCase()}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl text-slate-100 space-y-5 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-bold">
              ★
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Xuất file Anki Flashcards (.txt / .csv)
                <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-mono">
                  {count} thẻ
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Đồng bộ ôn tập Spaced Repetition không giới hạn trên Anki PC, Mac, iOS và Android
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

        {/* What is Anki? */}
        <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-4 space-y-2">
          <h3 className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5" />
            Anki là gì & Tại sao sinh viên nên xuất file này?
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            <b className="text-white">Anki</b> là phần mềm ghi nhớ flashcard mã nguồn mở theo phương pháp lặp lại ngắt quãng (Spaced Repetition) nổi tiếng nhất thế giới.
            Khi bạn xuất file từ <b className="text-emerald-400">Đậu Language</b>, file đã được định dạng chuẩn xác với mã hóa <b>UTF-8 BOM</b> (không bao giờ bị lỗi dấu tiếng Việt hay chữ Hán/Kanji/Umlauts) và phân bổ sẵn các cột:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-[11px] font-mono text-slate-300">
            <div className="rounded-lg bg-slate-900/80 p-1.5 border border-slate-800">✓ Mặt trước (Từ vựng)</div>
            <div className="rounded-lg bg-slate-900/80 p-1.5 border border-slate-800">✓ Mặt sau (Nghĩa tiếng Việt)</div>
            <div className="rounded-lg bg-slate-900/80 p-1.5 border border-slate-800">✓ Phiên âm IPA / Pinyin</div>
            <div className="rounded-lg bg-slate-900/80 p-1.5 border border-slate-800">✓ Câu ví dụ song ngữ</div>
            <div className="rounded-lg bg-slate-900/80 p-1.5 border border-slate-800">✓ Sắc thái & Collocation</div>
            <div className="rounded-lg bg-slate-900/80 p-1.5 border border-slate-800">✓ Thẻ Tags (Cấp độ & Chứng chỉ)</div>
          </div>
        </div>

        {/* 3 Step Tutorial */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
            3 Bước nhập file vào Anki trong 10 giây:
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-2">
              <div className="w-7 h-7 rounded-xl bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center text-xs">
                1
              </div>
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                Tải file về máy
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Bấm nút <b className="text-white">"Tải file Anki (.txt)"</b> bên dưới. Bạn sẽ nhận được file chứa đầy đủ từ vựng và phiên âm.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-2">
              <div className="w-7 h-7 rounded-xl bg-cyan-500/20 text-cyan-400 font-bold flex items-center justify-center text-xs">
                2
              </div>
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Laptop className="w-3.5 h-3.5 text-cyan-400" />
                Mở Anki & Chọn Import
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Trên Anki máy tính: Bấm menu <b>File → Import...</b> (hoặc phím tắt <code>Ctrl + I</code>), chọn file vừa tải về.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-2">
              <div className="w-7 h-7 rounded-xl bg-purple-500/20 text-purple-400 font-bold flex items-center justify-center text-xs">
                3
              </div>
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-purple-400" />
                Đồng bộ vào Điện thoại
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Bấm nút <b>Sync (Đồng bộ)</b> trên Anki để thẻ tự động nhảy sang app AnkiMobile (iOS) hoặc AnkiDroid (Android).
              </p>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-800">
          <div className="text-xs text-slate-400">
            Đang chọn xuất: <b className="text-white">{count} thẻ từ vựng</b>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-800 text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            >
              Đóng
            </button>
            <button
              onClick={handleDownload}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-xs font-bold text-white shadow-lg shadow-emerald-950 transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Tải file Anki (.txt) ngay</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
