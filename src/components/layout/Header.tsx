import React, { useState, useRef } from 'react';
import {
  BookMarked,
  BookOpen,
  Check,
  Compass,
  Database,
  Download,
  Flame,
  Globe,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Trophy,
  Upload,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { SHARED_APP_URL, useApp } from '../../context/AppContext.tsx';
import { SUPPORTED_LANGUAGES } from '../../data/initialData.ts';
import { PWAInstallButton } from '../pwa/PWAInstallButton.tsx';
import { CloudAuthButton } from '../auth/CloudAuthButton.tsx';
import { DauLogo } from '../common/DauLogo.tsx';
import { playChime } from '../../utils/notifications.ts';

export const Header: React.FC = () => {
  const {
    userProfile,
    updateUserProfile,
    selectedLanguage,
    setSelectedLanguage,
    activeTab,
    setActiveTab,
    dueCards,
    zenMode,
    setZenMode,
    mandatoryCards,
    flashcards,
    decks,
    exportDataJson,
    importDataJson,
  } = useApp();

  const [copiedLink, setCopiedLink] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{ text: string; isError?: boolean } | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement>(null);

  const activeUrl = userProfile.customAppUrl || SHARED_APP_URL;

  const handleCopyShareLink = () => {
    navigator.clipboard.writeText(activeUrl);
    setCopiedLink(true);
    playChime('click');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleExportBackup = () => {
    exportDataJson();
    playChime('success');
    setBackupMessage({ text: 'Đã xuất file sao lưu JSON thành công!' });
    setTimeout(() => setBackupMessage(null), 3000);
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const success = importDataJson(text);
      if (success) {
        playChime('success');
        setBackupMessage({ text: 'Đã khôi phục dữ liệu từ file JSON thành công!' });
      } else {
        playChime('click');
        setBackupMessage({ text: 'Cấu trúc file sao lưu không hợp lệ.', isError: true });
      }
    } catch {
      playChime('click');
      setBackupMessage({ text: 'Không thể đọc file sao lưu.', isError: true });
    } finally {
      if (e.target) e.target.value = '';
      setTimeout(() => setBackupMessage(null), 4000);
    }
  };

  // Calculate user level from XP (100 XP per level)
  const currentXP = userProfile.xp || 0;
  const levelNumber = Math.floor(currentXP / 100) + 1;
  const xpInCurrentLevel = currentXP % 100;

  // Language color system: English: Cyan, Japanese: Amber, Chinese: Emerald, Korean: Coral
  const getLanguageAccent = (code: string) => {
    switch (code) {
      case 'en':
        return 'text-[#38D9F2] border-[#38D9F2]/40 bg-[#38D9F2]/10';
      case 'ja':
        return 'text-[#FFC857] border-[#FFC857]/40 bg-[#FFC857]/10';
      case 'zh':
        return 'text-[#21C995] border-[#21C995]/40 bg-[#21C995]/10';
      case 'ko':
        return 'text-[#FF7A90] border-[#FF7A90]/40 bg-[#FF7A90]/10';
      default:
        return 'text-[#8057F5] border-[#8057F5]/40 bg-[#8057F5]/10';
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-[#1E2C52] bg-[#0B1020]/90 backdrop-blur-xl transition-colors">
        {/* Top Branding & Fast Controls Row */}
        <div className="mx-auto flex max-w-6xl items-center justify-between px-3 py-2.5 sm:px-6">
          {/* Brand & Language Selection */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('srs')}
              className="group cursor-pointer text-left transition-transform active:scale-98 focus:outline-none"
              title="Mr. Đậu Language - Trang chủ"
            >
              <DauLogo size="md" />
            </button>

            {/* Language Selector with distinct accent border */}
            <div className="relative">
              <select
                aria-label="Chọn ngôn ngữ học tập"
                value={selectedLanguage}
                onChange={(e) => {
                  const nextLang = e.target.value as any;
                  setSelectedLanguage(nextLang);
                  updateUserProfile({ targetLanguage: nextLang });
                }}
                className={`appearance-none rounded-xl border py-1.5 pl-3 pr-7 text-xs font-bold transition cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#38D9F2] ${getLanguageAccent(
                  selectedLanguage
                )}`}
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code} className="bg-[#121B33] text-[#F7F8FF]">
                    {lang.flag} {lang.name} ({lang.code.toUpperCase()})
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs opacity-70">
                ▾
              </div>
            </div>
          </div>

          {/* Metrics & Quick Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Level & XP Badge */}
            <div
              className="flex items-center gap-1.5 rounded-xl border border-[#21C995]/30 bg-[#121B33] px-2.5 py-1 text-xs font-bold text-[#F7F8FF] cursor-pointer hover:border-[#21C995]/60 transition shadow-sm"
              title={`Cấp độ ${levelNumber} • ${xpInCurrentLevel}/100 XP lên cấp tiếp theo`}
              onClick={() => setActiveTab('progress')}
            >
              <span className="text-[#21C995] font-mono">⚡ Lv.{levelNumber}</span>
              <span className="text-[#1E2C52]">|</span>
              <span className="text-[11px] font-mono text-[#38D9F2]">{currentXP} XP</span>
            </div>

            {/* Daily Streak Indicator */}
            <div
              className="flex items-center gap-1.5 rounded-xl border border-[#FFC857]/30 bg-[#121B33] px-2.5 py-1 text-xs font-bold text-[#FFC857] shadow-sm"
              title={`Chuỗi học tập liên tục: ${userProfile.streak} ngày`}
            >
              <Flame className="w-3.5 h-3.5 text-[#FFC857] fill-[#FFC857]" />
              <span className="font-mono">{userProfile.streak}d</span>
            </div>

            {/* Quick Data / Backup Button */}
            <button
              onClick={() => setIsBackupModalOpen(true)}
              className="flex items-center gap-1 rounded-xl border border-[#1E2C52] bg-[#121B33] hover:border-[#38D9F2]/50 hover:bg-[#172242] px-2.5 py-1 text-xs font-medium text-[#AAB6CC] hover:text-[#38D9F2] transition cursor-pointer shadow-sm"
              title="Quản lý dữ liệu & Sao lưu dự phòng"
            >
              <Database className="w-3.5 h-3.5 text-[#38D9F2]" />
              <span className="hidden md:inline">Sao lưu</span>
            </button>

            {/* Quick Share Link Button */}
            <button
              onClick={handleCopyShareLink}
              className="flex items-center gap-1 rounded-xl border border-[#1E2C52] bg-[#121B33] hover:border-[#38D9F2]/50 hover:bg-[#172242] px-2 py-1 text-xs font-medium text-[#AAB6CC] hover:text-[#F7F8FF] transition cursor-pointer shadow-sm"
              title={`Sao chép link web: ${activeUrl}`}
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-[#21C995]" /> : <Globe className="w-3.5 h-3.5 text-[#38D9F2]" />}
              <span className="hidden lg:inline">{copiedLink ? 'Đã sao chép' : 'Link Web'}</span>
            </button>

            {/* Sound Toggle */}
            <button
              onClick={() => updateUserProfile({ soundEnabled: !userProfile.soundEnabled })}
              className="rounded-xl border border-[#1E2C52] bg-[#121B33] p-1.5 text-[#AAB6CC] hover:text-[#F7F8FF] hover:border-[#2A3B6B] transition cursor-pointer"
              title={userProfile.soundEnabled ? 'Tắt âm hiệu ứng' : 'Bật âm hiệu ứng'}
            >
              {userProfile.soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#21C995]" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            {/* Zen Focus Button */}
            <button
              onClick={() => setZenMode(!zenMode)}
              className="flex items-center gap-1 rounded-xl border border-[#8057F5]/40 bg-[#8057F5]/10 px-2.5 py-1 text-xs font-medium text-[#F7F8FF] hover:bg-[#8057F5]/20 hover:border-[#8057F5]/70 transition cursor-pointer shadow-sm"
              title="Kích hoạt chế độ Tĩnh tâm Pomodoro"
            >
              <Zap className="w-3.5 h-3.5 text-[#8057F5]" />
              <span className="hidden sm:inline">Tĩnh tâm</span>
            </button>

            {/* PWA Install Button */}
            <PWAInstallButton />

            {/* Google Login & Cloud Firestore Sync Button */}
            <CloudAuthButton />
          </div>
        </div>

        {/* Refined Navigation Tabs with Active Colored Underlines */}
        <nav className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-3 py-1.5 sm:px-6 no-scrollbar border-t border-[#1E2C52]/70">
          <button
            onClick={() => setActiveTab('srs')}
            className={`group relative flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs transition cursor-pointer select-none ${
              activeTab === 'srs'
                ? 'bg-[#121B33] text-[#F7F8FF] font-bold shadow-sm'
                : 'text-[#AAB6CC] hover:text-[#F7F8FF] hover:bg-[#121B33]/60'
            }`}
          >
            <BookOpen className={`w-3.5 h-3.5 ${activeTab === 'srs' ? 'text-[#21C995]' : 'text-[#7483A3] group-hover:text-[#21C995]'}`} />
            <span>Ôn tập SRS</span>
            {dueCards.length > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-r from-[#21C995] to-[#38D9F2] px-1 text-[10px] font-black text-[#0B1020]">
                {dueCards.length}
              </span>
            )}
            {activeTab === 'srs' && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-gradient-to-r from-[#21C995] to-[#38D9F2]" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('vault')}
            className={`group relative flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs transition cursor-pointer select-none ${
              activeTab === 'vault'
                ? 'bg-[#121B33] text-[#F7F8FF] font-bold shadow-sm'
                : 'text-[#AAB6CC] hover:text-[#F7F8FF] hover:bg-[#121B33]/60'
            }`}
          >
            <BookMarked className={`w-3.5 h-3.5 ${activeTab === 'vault' ? 'text-[#FFC857]' : 'text-[#7483A3] group-hover:text-[#FFC857]'}`} />
            <span>Kho từ vựng</span>
            {mandatoryCards.length > 0 && (
              <span className="rounded bg-[#FFC857]/20 px-1 py-0.2 text-[9px] font-bold text-[#FFC857]">
                ★ {mandatoryCards.length}
              </span>
            )}
            {activeTab === 'vault' && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#FFC857]" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('scenarios')}
            className={`group relative flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs transition cursor-pointer select-none ${
              activeTab === 'scenarios'
                ? 'bg-[#121B33] text-[#F7F8FF] font-bold shadow-sm'
                : 'text-[#AAB6CC] hover:text-[#F7F8FF] hover:bg-[#121B33]/60'
            }`}
          >
            <Compass className={`w-3.5 h-3.5 ${activeTab === 'scenarios' ? 'text-[#38D9F2]' : 'text-[#7483A3] group-hover:text-[#38D9F2]'}`} />
            <span>Tình huống</span>
            {activeTab === 'scenarios' && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#38D9F2]" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('tutor')}
            className={`group relative flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs transition cursor-pointer select-none ${
              activeTab === 'tutor'
                ? 'bg-[#121B33] text-[#F7F8FF] font-bold shadow-sm'
                : 'text-[#AAB6CC] hover:text-[#F7F8FF] hover:bg-[#121B33]/60'
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 ${activeTab === 'tutor' ? 'text-[#8057F5]' : 'text-[#7483A3] group-hover:text-[#8057F5]'}`} />
            <span>Gia sư AI</span>
            {activeTab === 'tutor' && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#8057F5]" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('tests')}
            className={`group relative flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs transition cursor-pointer select-none ${
              activeTab === 'tests'
                ? 'bg-[#121B33] text-[#F7F8FF] font-bold shadow-sm'
                : 'text-[#AAB6CC] hover:text-[#F7F8FF] hover:bg-[#121B33]/60'
            }`}
          >
            <GraduationCap className={`w-3.5 h-3.5 ${activeTab === 'tests' ? 'text-[#FF7A90]' : 'text-[#7483A3] group-hover:text-[#FF7A90]'}`} />
            <span>Thi thử</span>
            {activeTab === 'tests' && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#FF7A90]" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('progress')}
            className={`group relative flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs transition cursor-pointer select-none ${
              activeTab === 'progress'
                ? 'bg-[#121B33] text-[#F7F8FF] font-bold shadow-sm'
                : 'text-[#AAB6CC] hover:text-[#F7F8FF] hover:bg-[#121B33]/60'
            }`}
          >
            <Flame className={`w-3.5 h-3.5 ${activeTab === 'progress' ? 'text-[#FFC857]' : 'text-[#7483A3] group-hover:text-[#FFC857]'}`} />
            <span>Tiến độ</span>
            {activeTab === 'progress' && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#FFC857]" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`group relative flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs transition cursor-pointer select-none ${
              activeTab === 'leaderboard'
                ? 'bg-[#121B33] text-[#F7F8FF] font-bold shadow-sm'
                : 'text-[#AAB6CC] hover:text-[#F7F8FF] hover:bg-[#121B33]/60'
            }`}
          >
            <Trophy className={`w-3.5 h-3.5 ${activeTab === 'leaderboard' ? 'text-[#FFC857]' : 'text-[#7483A3] group-hover:text-[#FFC857]'}`} />
            <span>Xếp hạng</span>
            {activeTab === 'leaderboard' && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#FFC857]" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('community')}
            className={`group relative flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs transition cursor-pointer select-none ${
              activeTab === 'community'
                ? 'bg-[#121B33] text-[#F7F8FF] font-bold shadow-sm'
                : 'text-[#AAB6CC] hover:text-[#F7F8FF] hover:bg-[#121B33]/60'
            }`}
          >
            <Users className={`w-3.5 h-3.5 ${activeTab === 'community' ? 'text-[#8057F5]' : 'text-[#7483A3] group-hover:text-[#8057F5]'}`} />
            <span>Học nhóm & Phòng ảo</span>
            {activeTab === 'community' && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#8057F5]" />
            )}
          </button>

          {/* Admin Tab */}
          <button
            onClick={() => setActiveTab('admin')}
            className={`group relative flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs transition cursor-pointer ml-auto select-none ${
              activeTab === 'admin'
                ? 'bg-[#8057F5] text-white font-bold shadow-md shadow-[#8057F5]/30'
                : 'text-[#38D9F2] hover:text-white bg-[#121B33] hover:bg-[#172242] border border-[#1E2C52]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin</span>
            {activeTab === 'admin' && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#38D9F2]" />
            )}
          </button>
        </nav>
      </header>

      {/* Quick Data / Backup Modal */}
      {isBackupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="w-full max-w-lg rounded-3xl border border-[#1E2C52] bg-[#121B33] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#1E2C52] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#38D9F2]/10 border border-[#38D9F2]/30 text-[#38D9F2]">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#F7F8FF]">Quản Lý Dữ Liệu & Sao Lưu</h3>
                  <p className="text-[11px] text-[#AAB6CC]">Mr. Đậu Language Foundation v1.2.0</p>
                </div>
              </div>
              <button
                onClick={() => setIsBackupModalOpen(false)}
                className="rounded-xl p-1.5 text-[#AAB6CC] hover:text-[#F7F8FF] hover:bg-[#172242] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Current Data Overview */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-2xl border border-[#1E2C52] bg-[#0B1020] p-3">
                <span className="text-[10px] text-[#AAB6CC] block">Bộ từ</span>
                <span className="text-base font-extrabold text-[#38D9F2] font-mono mt-0.5">{decks.length}</span>
              </div>
              <div className="rounded-2xl border border-[#1E2C52] bg-[#0B1020] p-3">
                <span className="text-[10px] text-[#AAB6CC] block">Thẻ từ vựng</span>
                <span className="text-base font-extrabold text-[#21C995] font-mono mt-0.5">{flashcards.length}</span>
              </div>
              <div className="rounded-2xl border border-[#1E2C52] bg-[#0B1020] p-3">
                <span className="text-[10px] text-[#AAB6CC] block">Ngôn ngữ đích</span>
                <span className="text-base font-extrabold text-[#FFC857] font-mono mt-0.5">{selectedLanguage.toUpperCase()}</span>
              </div>
            </div>

            {/* Actions: Export & Import */}
            <div className="space-y-3 pt-1">
              <div className="rounded-2xl border border-[#1E2C52] bg-[#0B1020] p-4 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-[#F7F8FF] block">Xuất file sao lưu (Export JSON)</span>
                  <span className="text-[11px] text-[#AAB6CC]">Tải toàn bộ tiến độ, thẻ nhớ và cấu hình cá nhân về máy</span>
                </div>
                <button
                  onClick={handleExportBackup}
                  className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8057F5] to-[#38D9F2] px-4 py-2 text-xs font-bold text-white hover:opacity-90 transition cursor-pointer shadow"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải JSON</span>
                </button>
              </div>

              <div className="rounded-2xl border border-[#1E2C52] bg-[#0B1020] p-4 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-[#F7F8FF] block">Khôi phục từ file (Import JSON)</span>
                  <span className="text-[11px] text-[#AAB6CC]">Nạp lại bản sao lưu đã lưu từ trước mà không mất dữ liệu</span>
                </div>
                <button
                  onClick={() => backupFileInputRef.current?.click()}
                  className="flex items-center gap-1.5 rounded-xl border border-[#38D9F2]/40 bg-[#38D9F2]/10 px-4 py-2 text-xs font-bold text-[#38D9F2] hover:bg-[#38D9F2]/20 transition cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Chọn file</span>
                </button>
                <input
                  ref={backupFileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleImportFileChange}
                  className="hidden"
                />
              </div>
            </div>

            {/* Notification message */}
            {backupMessage && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                  backupMessage.isError
                    ? 'bg-[#FF7A90]/10 text-[#FF7A90] border-[#FF7A90]/30'
                    : 'bg-[#21C995]/10 text-[#21C995] border-[#21C995]/30'
                }`}
              >
                {backupMessage.isError ? <span>⚠</span> : <Check className="w-4 h-4 text-[#21C995]" />}
                <span>{backupMessage.text}</span>
              </div>
            )}

            <div className="flex items-center justify-end pt-2">
              <button
                onClick={() => setIsBackupModalOpen(false)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-[#AAB6CC] hover:text-[#F7F8FF] cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
