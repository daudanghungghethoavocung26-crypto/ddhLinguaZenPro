import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  FolderPlus,
  Globe,
  HelpCircle,
  Layers,
  Lock,
  Plus,
  QrCode,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Unlock,
  Upload,
  Users,
} from 'lucide-react';
import { SHARED_APP_URL, useApp } from '../../context/AppContext.tsx';
import { CEFRLevel, Deck } from '../../types/index.ts';
import { playChime } from '../../utils/notifications.ts';
import { BulkContentImporter } from './BulkContentImporter.tsx';
import { RealStudentsManager } from './RealStudentsManager.tsx';

export const AdminDashboardView: React.FC = () => {
  const {
    userProfile,
    updateUserProfile,
    isAdmin,
    toggleAdminRole,
    decks,
    createDeck,
    updateDeck,
    deleteDeck,
    flashcards,
    batchImportCards,
    selectedLanguage,
  } = useApp();

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedLiveLink, setCopiedLiveLink] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [isAddDeckModalOpen, setIsAddDeckModalOpen] = useState(false);
  const [isBatchImportModalOpen, setIsBatchImportModalOpen] = useState(false);
  const [batchDeckId, setBatchDeckId] = useState<string>(decks[0]?.id || '');
  const [batchText, setBatchText] = useState('');
  const [customUrlInput, setCustomUrlInput] = useState(
    userProfile.customAppUrl || 'https://daudanghung123.asia-northeast1.run.app'
  );
  const [saveUrlSuccess, setSaveUrlSuccess] = useState(false);
  const [adminSection, setAdminSection] = useState<'students' | 'overview' | 'bulk-importer'>('students');

  const currentDecks = decks.filter((d) => d.language === selectedLanguage);
  const currentCards = flashcards.filter((c) => c.language === selectedLanguage);

  const handleCopyLink = (url: string, type: 'custom' | 'live') => {
    navigator.clipboard.writeText(url);
    if (type === 'custom') {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } else {
      setCopiedLiveLink(true);
      setTimeout(() => setCopiedLiveLink(false), 2000);
    }
    playChime('click');
  };

  const handleSaveCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({ customAppUrl: customUrlInput.trim() });
    setSaveUrlSuccess(true);
    playChime('success');
    setTimeout(() => setSaveUrlSuccess(false), 2500);
  };

  const handleBatchImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchText.trim() || !batchDeckId) return;

    const lines = batchText.split('\n').filter((l) => l.trim().length > 0);
    const newCards: any[] = [];

    lines.forEach((line) => {
      const parts = line.split('|').map((p) => p.trim());
      const word = parts[0];
      const meaning = parts[1] || 'Đang cập nhật';
      const example = parts[2] || `Example sentence for ${word}.`;
      const level = (parts[3] as CEFRLevel) || 'B1';

      if (word) {
        newCards.push({
          targetWord: word,
          phonetic: `/${word.toLowerCase()}/`,
          partOfSpeech: 'noun',
          meaningVi: meaning,
          nuanceNote: 'Từ vựng do Giáo viên / Admin thêm vào.',
          collocation: '',
          exampleSentence: example,
          exampleTranslation: '',
          level,
          language: selectedLanguage,
          isMandatory: true,
        });
      }
    });

    if (newCards.length > 0) {
      batchImportCards(batchDeckId, newCards);
      setBatchText('');
      setIsBatchImportModalOpen(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 animate-fadeIn pb-12">
      {/* Admin Identity Card */}
      <div className="rounded-3xl border border-[#8057F5]/30 bg-gradient-to-r from-[#121B33] via-[#1a1e3d] to-[#121B33] p-5 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-[#8057F5]/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#8057F5]/15 border border-[#8057F5]/30 text-[#8057F5]">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold text-[#F7F8FF] tracking-tight">
                  Trung Tâm Quản Trị Viên (Admin Center)
                </h1>
                <span className="rounded-md bg-[#8057F5]/20 px-2 py-0.5 text-[9px] font-bold text-[#8057F5] border border-[#8057F5]/30">
                  SUPER ADMIN
                </span>
              </div>
              <p className="text-xs text-[#AAB6CC] mt-0.5">
                Email: <strong className="text-[#F7F8FF]">{userProfile.email}</strong> ({userProfile.name})
              </p>
            </div>
          </div>

          <button
            onClick={toggleAdminRole}
            className={`flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold transition cursor-pointer border shadow-md ${
              isAdmin
                ? 'bg-[#21C995]/20 border-[#21C995]/40 text-[#21C995]'
                : 'bg-[#172242] border-[#1E2C52] text-[#AAB6CC] hover:text-[#F7F8FF]'
            }`}
          >
            {isAdmin ? <Unlock className="w-4 h-4 text-[#21C995]" /> : <Lock className="w-4 h-4" />}
            <span>{isAdmin ? 'Đang bật quyền Admin' : 'Chế độ Học viên'}</span>
          </button>
        </div>
      </div>

      {/* Admin Section Tabs */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#1E2C52] bg-[#121B33] p-1.5 shadow-md">
        <button
          onClick={() => {
            setAdminSection('students');
            playChime('click');
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            adminSection === 'students'
              ? 'gradient-hero-btn text-[#0B1020] shadow-md font-extrabold'
              : 'text-[#AAB6CC] hover:text-[#F7F8FF] hover:bg-[#172242]'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Danh Sách Học Sinh (Firestore Realtime)</span>
          <span className="rounded bg-[#0B1020]/40 px-1.5 py-0.2 text-[9px] font-extrabold text-current">
            Dữ liệu thật
          </span>
        </button>

        <button
          onClick={() => {
            setAdminSection('overview');
            playChime('click');
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            adminSection === 'overview'
              ? 'bg-[#8057F5] text-[#F7F8FF] shadow-md font-extrabold'
              : 'text-[#AAB6CC] hover:text-[#F7F8FF] hover:bg-[#172242]'
          }`}
        >
          <Globe className="w-4 h-4 text-[#38D9F2]" />
          <span>Tổng Quan & Quản Lý Bộ Từ</span>
        </button>

        <button
          onClick={() => {
            setAdminSection('bulk-importer');
            playChime('click');
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            adminSection === 'bulk-importer'
              ? 'bg-[#21C995] text-[#0B1020] shadow-md font-extrabold'
              : 'text-[#21C995] hover:text-[#F7F8FF] hover:bg-[#172242]'
          }`}
        >
          <Database className="w-4 h-4 text-[#21C995]" />
          <span>Trình Nhập Liệu Hàng Loạt (Supabase & Cloudinary)</span>
          <span className="rounded bg-[#21C995]/20 px-1.5 py-0.2 text-[9px] font-bold text-[#21C995] border border-[#21C995]/30">
            Mới
          </span>
        </button>
      </div>

      {/* View: Real Students Manager (Firestore) */}
      {adminSection === 'students' && <RealStudentsManager />}

      {/* View: Bulk Content Importer */}
      {adminSection === 'bulk-importer' && <BulkContentImporter />}

      {/* View: Overview & Deck Management */}
      {adminSection === 'overview' && (
        <>
          {/* Web Link & Custom Domain Configuration */}
          <div className="rounded-3xl border border-[#1E2C52] bg-[#121B33] p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-[#F7F8FF] uppercase tracking-wider flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#38D9F2]" />
                <span>Tạo Link Web & Cấu Hình Tên Miền</span>
              </h2>
              <span className="text-[10px] text-[#38D9F2] font-mono font-semibold">Tên Miền Đích</span>
            </div>

            {/* Custom URL Input Form */}
            <form onSubmit={handleSaveCustomUrl} className="space-y-2">
              <label className="text-xs font-medium text-[#AAB6CC] block">
                Link Web Tùy Chọn Theo Mong Muốn Của Bạn:
              </label>
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <input
                  type="text"
                  value={customUrlInput}
                  onChange={(e) => setCustomUrlInput(e.target.value)}
                  placeholder="https://daudanghung123.asia-northeast1.run.app"
                  className="flex-1 w-full rounded-2xl border border-[#1E2C52] bg-[#0B1020] px-3.5 py-2.5 text-xs text-[#38D9F2] font-mono focus:outline-none focus:border-[#38D9F2]"
                />
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="submit"
                    className="rounded-2xl gradient-hero-btn px-4 py-2.5 text-xs font-bold text-[#0B1020] transition cursor-pointer"
                  >
                    Lưu link
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyLink(customUrlInput, 'custom')}
                    className="rounded-2xl border border-[#1E2C52] bg-[#172242] hover:bg-[#1E2C52] px-3.5 py-2.5 text-xs font-semibold text-[#F7F8FF] flex items-center gap-1.5 transition cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-[#21C995]" /> : <Copy className="w-3.5 h-3.5 text-[#AAB6CC]" />}
                    <span>{copiedLink ? 'Đã sao chép' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQR(!showQR)}
                    className="rounded-2xl border border-[#1E2C52] bg-[#172242] hover:bg-[#1E2C52] p-2.5 text-[#AAB6CC] hover:text-[#F7F8FF] transition cursor-pointer"
                    title="Mã QR"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {saveUrlSuccess && (
                <p className="text-xs text-[#21C995] font-semibold animate-fadeIn flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Đã lưu thành công link chia sẻ tùy chỉnh!</span>
                </p>
              )}
            </form>

            {/* QR Code preview */}
            {showQR && (
              <div className="rounded-2xl bg-[#0B1020] p-4 border border-[#1E2C52] flex flex-col items-center justify-center space-y-2 animate-fadeIn">
                <div className="bg-white p-3 rounded-2xl shadow-md">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                      customUrlInput || SHARED_APP_URL
                    )}`}
                    alt="App QR Code"
                    className="h-36 w-36"
                  />
                </div>
                <span className="text-[11px] text-[#AAB6CC]">Quét mã QR để mở app trên điện thoại học sinh</span>
              </div>
            )}
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-[#1E2C52] bg-[#121B33] p-4 shadow-md">
              <span className="text-[10px] text-[#7483A3] uppercase font-bold block">Tổng Bộ Từ</span>
              <span className="text-xl font-bold font-mono text-[#38D9F2] mt-1 block">
                {currentDecks.length}
              </span>
            </div>
            <div className="rounded-2xl border border-[#1E2C52] bg-[#121B33] p-4 shadow-md">
              <span className="text-[10px] text-[#7483A3] uppercase font-bold block">Tổng Thẻ Từ</span>
              <span className="text-xl font-bold font-mono text-[#21C995] mt-1 block">
                {currentCards.length}
              </span>
            </div>
            <div className="rounded-2xl border border-[#1E2C52] bg-[#121B33] p-4 shadow-md">
              <span className="text-[10px] text-[#7483A3] uppercase font-bold block">Bắt Buộc</span>
              <span className="text-xl font-bold font-mono text-[#FFC857] mt-1 block">
                {currentDecks.filter((d) => d.isMandatory).length}
              </span>
            </div>
            <div className="rounded-2xl border border-[#1E2C52] bg-[#121B33] p-4 shadow-md">
              <span className="text-[10px] text-[#7483A3] uppercase font-bold block">Ngôn Ngữ</span>
              <span className="text-xl font-bold font-mono text-[#FF7A90] mt-1 block uppercase">
                {selectedLanguage}
              </span>
            </div>
          </div>

          {/* Deck Management Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#F7F8FF] uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#FFC857]" />
                <span>Quản Lý Các Bộ Từ ({currentDecks.length})</span>
              </h2>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsBatchImportModalOpen(true)}
                  className="flex items-center gap-1.5 rounded-xl border border-[#1E2C52] bg-[#172242] hover:bg-[#1E2C52] px-3.5 py-2 text-xs font-semibold text-[#F7F8FF] transition cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#38D9F2]" />
                  <span>Nhập nhanh TXT</span>
                </button>
                <button
                  onClick={() => setIsAddDeckModalOpen(true)}
                  className="flex items-center gap-1.5 rounded-xl gradient-hero-btn px-4 py-2 text-xs font-bold text-[#0B1020] transition cursor-pointer shadow-md"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tạo Bộ Từ Mới</span>
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {currentDecks.map((deck) => {
                const cardCount = flashcards.filter((c) => c.deckId === deck.id).length;
                const masteredInDeck = flashcards.filter((c) => c.deckId === deck.id && (c.srs?.state === 'mastered' || (c.srs?.repetition || 0) >= 3)).length;
                const progress = cardCount > 0 ? Math.round((masteredInDeck / cardCount) * 100) : 0;

                return (
                  <div
                    key={deck.id}
                    className="rounded-2xl border border-[#1E2C52] bg-[#121B33] p-4 space-y-3 shadow-md hover:border-[#2A3B6B] transition"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-[#0B1020] px-2 py-0.5 text-[10px] font-mono font-bold text-[#FFC857] border border-[#1E2C52]">
                            {deck.level}
                          </span>
                          {deck.isMandatory && (
                            <span className="rounded-md bg-[#FFC857]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#FFC857]">
                              ★ Bắt buộc
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2 text-sm font-bold text-[#F7F8FF]">{deck.title}</h3>
                        <p className="text-xs text-[#AAB6CC] line-clamp-1">{deck.description}</p>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[#AAB6CC]">
                        <span>
                          {cardCount} từ ({masteredInDeck} đã thuộc)
                        </span>
                        <span className="font-mono text-xs font-bold text-[#21C995]">{progress}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0B1020] border border-[#1E2C52]">
                        <div
                          className="h-full bg-gradient-to-r from-[#21C995] to-[#38D9F2]"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-[#1E2C52] text-[11px] text-[#AAB6CC]">
                      <span>Hạn: {deck.targetDueDate || 'Không'}</span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleCopyLink(`${customUrlInput || SHARED_APP_URL}?deck=${deck.id}`, 'custom')}
                          className="text-[#38D9F2] hover:underline flex items-center gap-1 text-[11px]"
                        >
                          <Share2 className="w-3 h-3" />
                          <span>Link</span>
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Bạn có chắc muốn xóa bộ từ "${deck.title}"?`)) {
                              deleteDeck(deck.id);
                            }
                          }}
                          className="text-[#FF7A90] hover:text-[#FF7A90]/80 p-0.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Modal: Thêm Bộ Từ Mới */}
      {isAddDeckModalOpen && (
        <CreateDeckModal
          onClose={() => setIsAddDeckModalOpen(false)}
          onCreate={createDeck}
          selectedLanguage={selectedLanguage}
        />
      )}

      {/* Modal: Nhập từ hàng loạt */}
      {isBatchImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#121B33] border border-[#1E2C52] p-6 shadow-2xl space-y-3.5">
            <h3 className="text-sm font-bold text-[#F7F8FF] flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#38D9F2]" />
              <span>Nhập Từ Hàng Loạt Vào Bộ Từ</span>
            </h3>

            <p className="text-xs text-[#AAB6CC]">
              Định dạng mỗi dòng: <code className="text-[#38D9F2] font-mono">Từ | Nghĩa | Ví dụ | Cấp độ</code>
            </p>

            <form onSubmit={handleBatchImport} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-[#AAB6CC]">Chọn Bộ Từ Đích</label>
                <select
                  value={batchDeckId}
                  onChange={(e) => setBatchDeckId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#1E2C52] bg-[#0B1020] px-3 py-2 text-xs text-[#F7F8FF] focus:outline-none focus:border-[#38D9F2]"
                >
                  {currentDecks.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.isMandatory ? '★ ' : ''}
                      {d.title} ({d.level})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#AAB6CC]">Danh Sách Từ Vựng</label>
                <textarea
                  rows={6}
                  required
                  placeholder={`meticulous | tỉ mỉ cẩn trọng | She is meticulous with details. | B2\nstreamline | tinh gọn quy trình | We need to streamline workflow. | B2`}
                  value={batchText}
                  onChange={(e) => setBatchText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#1E2C52] bg-[#0B1020] p-3 text-xs text-[#F7F8FF] font-mono placeholder-[#7483A3] focus:outline-none focus:border-[#38D9F2]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBatchImportModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-[#AAB6CC] hover:text-[#F7F8FF]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl gradient-hero-btn px-5 py-2 text-xs font-bold text-[#0B1020] transition"
                >
                  Xác nhận nhập
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface CreateDeckModalProps {
  onClose: () => void;
  onCreate: (deck: any) => void;
  selectedLanguage: any;
}

const CreateDeckModal: React.FC<CreateDeckModalProps> = ({ onClose, onCreate, selectedLanguage }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [level, setLevel] = useState<CEFRLevel>('B1');
  const [isMandatory, setIsMandatory] = useState(true);
  const [targetDueDate, setTargetDueDate] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onCreate({
      title: title.trim(),
      description: description.trim(),
      level,
      language: selectedLanguage,
      iconName: 'BookOpen',
      isMandatory,
      targetDueDate: targetDueDate || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#121B33] border border-[#1E2C52] p-6 shadow-2xl space-y-3.5">
        <h3 className="text-sm font-bold text-[#F7F8FF] flex items-center gap-2">
          <FolderPlus className="w-4 h-4 text-[#FFC857]" />
          <span>Tạo Bộ Từ Mới (Deck)</span>
        </h3>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-[#AAB6CC]">Tên Bộ Từ *</label>
            <input
              type="text"
              required
              placeholder="vd: Tiếng Anh Thương Mại & Email"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#1E2C52] bg-[#0B1020] px-3.5 py-2 text-xs text-[#F7F8FF] focus:outline-none focus:border-[#FFC857]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#AAB6CC]">Mô Tả</label>
            <textarea
              rows={2}
              placeholder="Mục tiêu bài học..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#1E2C52] bg-[#0B1020] px-3.5 py-2 text-xs text-[#F7F8FF] focus:outline-none focus:border-[#FFC857]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-semibold text-[#AAB6CC]">Cấp Độ CEFR</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as any)}
                className="mt-1 w-full rounded-xl border border-[#1E2C52] bg-[#0B1020] px-3 py-2 text-xs text-[#F7F8FF] focus:outline-none focus:border-[#FFC857]"
              >
                <option value="A1">A1</option>
                <option value="A2">A2</option>
                <option value="B1">B1</option>
                <option value="B2">B2</option>
                <option value="C1">C1</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#AAB6CC]">Hạn Chót</label>
              <input
                type="date"
                value={targetDueDate}
                onChange={(e) => setTargetDueDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#1E2C52] bg-[#0B1020] px-3 py-2 text-xs text-[#F7F8FF] focus:outline-none focus:border-[#FFC857]"
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#0B1020] p-3 border border-[#1E2C52] flex items-center justify-between">
            <span className="text-xs font-bold text-[#FFC857]">Bộ từ bắt buộc phải học</span>
            <input
              type="checkbox"
              checked={isMandatory}
              onChange={(e) => setIsMandatory(e.target.checked)}
              className="h-4 w-4 rounded border-[#1E2C52] text-[#FFC857] accent-[#FFC857]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-[#AAB6CC] hover:text-[#F7F8FF]"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-xl gradient-hero-btn px-5 py-2 text-xs font-bold text-[#0B1020] transition"
            >
              Tạo Bộ Từ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
