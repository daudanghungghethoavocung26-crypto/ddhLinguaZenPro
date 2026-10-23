import React, { useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  CheckCircle2,
  Clock,
  Download,
  Flame,
  GraduationCap,
  RefreshCw,
  Target,
  Upload,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { CEFRLevel } from '../../types/index.ts';
import { calculateRetentionRate } from '../../utils/srsEngine.ts';
import { requestNotificationPermission, sendDailyReminderNotification } from '../../utils/notifications.ts';

export const ProgressHabitsView: React.FC = () => {
  const {
    userProfile,
    updateUserProfile,
    flashcards,
    selectedLanguage,
    exportDataJson,
    importDataJson,
    resetAllToDefault,
  } = useApp();

  const [notificationGranted, setNotificationGranted] = useState<boolean>(() => {
    return typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted';
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const retention = calculateRetentionRate(flashcards.filter((c) => c.language === selectedLanguage));

  const handleEnableNotification = async () => {
    const granted = await requestNotificationPermission();
    setNotificationGranted(granted);
    if (granted) {
      updateUserProfile({ reminderEnabled: true });
      sendDailyReminderNotification(5, userProfile.streak);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const success = importDataJson(content);
      if (success) {
        setImportStatus('Khôi phục dữ liệu thành công!');
      } else {
        setImportStatus('File sao lưu không hợp lệ.');
      }
      setTimeout(() => setImportStatus(null), 4000);
    };
    reader.readAsText(file);
  };

  const levels: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

  // XP & Level calculations
  const currentXP = userProfile.xp || 0;
  const levelNumber = Math.floor(currentXP / 100) + 1;
  const xpInLevel = currentXP % 100;
  const dailyTarget = userProfile.dailyCardsTarget || 20;
  const todayCount = userProfile.todayReviewedCount || 0;
  const dailyPercent = Math.min(100, Math.round((todayCount / dailyTarget) * 100));

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Top Gamified Motivation Banner */}
      <div className="rounded-3xl border border-[#8057F5]/30 bg-gradient-to-r from-[#121B33] via-[#121B33] to-[#0B1020] p-5 shadow-xl relative overflow-hidden">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#8057F5]/10 blur-2xl" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8057F5]/20 to-[#38D9F2]/20 border border-[#8057F5]/40 text-[#38D9F2] font-mono font-black text-base shadow-sm">
              Lv.{levelNumber}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-white">Cấp Độ {levelNumber}</span>
                <span className="text-xs font-mono text-[#38D9F2] font-bold">{currentXP} XP</span>
              </div>
              <div className="flex items-center gap-2 mt-1.5">
                <div className="h-2 w-36 overflow-hidden rounded-full bg-[#0B1020] border border-[#1E2C52]">
                  <div
                    className="h-full bg-gradient-to-r from-[#8057F5] to-[#38D9F2]"
                    style={{ width: `${xpInLevel}%` }}
                  />
                </div>
                <span className="text-[10px] text-[#AAB6CC] font-mono font-bold">{xpInLevel}/100 XP</span>
              </div>
            </div>
          </div>

          {/* Daily Goal Streak */}
          <div className="flex items-center gap-4 self-start sm:self-auto">
            <div className="text-right">
              <span className="text-[11px] text-[#AAB6CC] block font-medium">Mục tiêu hôm nay</span>
              <span className="text-sm font-extrabold font-mono text-white">
                {todayCount}/{dailyTarget} thẻ ({dailyPercent}%)
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[#FFC857] font-black font-mono text-sm bg-[#FFC857]/10 px-3.5 py-2 rounded-2xl border border-[#FFC857]/30 shadow-sm">
              <Flame className="w-4 h-4 fill-[#FFC857]" />
              <span>{userProfile.streak} ngày</span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: CEFR Level Milestone & Weakness Radar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* CEFR Adaptive Roadmap */}
        <div className="rounded-3xl border border-[#1E2C52] bg-[#121B33] p-5 shadow-lg space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-[#21C995]" />
              <span>Khung Năng Lực CEFR</span>
            </h3>
            <span className="rounded-md bg-[#21C995]/15 px-2 py-0.5 text-xs font-extrabold text-[#21C995] border border-[#21C995]/30">
              Cấp hiện tại: {userProfile.currentLevel}
            </span>
          </div>

          {/* Stepper Roadmap */}
          <div className="flex items-center justify-between pt-1">
            {levels.map((lvl, index) => {
              const isCurrent = userProfile.currentLevel === lvl;
              const isPassed = levels.indexOf(userProfile.currentLevel) > index;
              return (
                <div key={lvl} className="flex flex-col items-center">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-2xl font-mono text-xs font-black transition-all ${
                      isCurrent
                        ? 'bg-gradient-to-r from-[#21C995] to-[#38D9F2] text-[#0B1020] ring-2 ring-[#21C995]/50 shadow-lg'
                        : isPassed
                        ? 'bg-[#0B1020] text-[#21C995] border border-[#21C995]/40'
                        : 'bg-[#0B1020] text-[#7483A3] border border-[#1E2C52]'
                    }`}
                  >
                    {isPassed ? '✓' : lvl}
                  </div>
                  <span className="mt-1 text-[10px] text-[#AAB6CC] font-bold font-mono">{lvl}</span>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl bg-[#0B1020] p-3.5 border border-[#1E2C52] text-xs text-[#AAB6CC] space-y-1">
            <span className="font-bold text-[#21C995] block">Lộ trình học cá nhân hóa:</span>
            <p className="text-[11px] text-[#AAB6CC]">• Ôn các thẻ SRS đến hạn để giữ vững chuỗi {userProfile.streak} ngày.</p>
            <p className="text-[11px] text-[#AAB6CC]">• Hoàn thành tối thiểu 1 kịch bản tình huống thực tế hoặc bài kiểm tra.</p>
          </div>
        </div>

        {/* Skill Weakness Radar */}
        <div className="rounded-3xl border border-[#1E2C52] bg-[#121B33] p-5 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#38D9F2]" />
              <span>Chỉ Số Năng Lực (Skill Radar)</span>
            </h3>
            <span className="text-[11px] text-[#38D9F2] font-mono font-bold">Độ bền: {retention}%</span>
          </div>

          <div className="space-y-2.5 pt-1">
            {[
              { label: 'Ngữ pháp (Grammar)', key: 'grammar', color: 'from-[#8057F5] to-[#6366F1]' },
              { label: 'Vốn từ (Vocabulary)', key: 'vocabulary', color: 'from-[#21C995] to-[#38D9F2]' },
              { label: 'Nghe hiểu (Listening)', key: 'listening', color: 'from-[#38D9F2] to-[#0EA5E9]' },
              { label: 'Phản xạ (Reflex)', key: 'reflex', color: 'from-[#FFC857] to-[#F59E0B]' },
              { label: 'Ứng dụng thực tế (Real Use)', key: 'realUse', color: 'from-[#FF7A90] to-[#EC4899]' },
            ].map((item) => {
              const val = userProfile.skillRadar[item.key as keyof typeof userProfile.skillRadar] || 60;
              return (
                <div key={item.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#AAB6CC] text-[11px] font-medium">{item.label}</span>
                    <span className="font-mono font-bold text-[#F7F8FF] text-[11px]">{val}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#0B1020] border border-[#1E2C52]">
                    <div
                      className={`h-full bg-gradient-to-r ${item.color}`}
                      style={{ width: `${val}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Habit & Daily Reminder */}
      <div className="rounded-3xl border border-[#1E2C52] bg-[#121B33] p-5 shadow-lg space-y-4">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
          <Bell className="w-4 h-4 text-[#FFC857]" />
          <span>Cài Đặt Mục Tiêu Học & Thông Báo Nhắc Nhở</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#0B1020] p-3.5 border border-[#1E2C52]">
            <span className="text-[11px] text-[#AAB6CC] block mb-1.5 font-medium">Mục tiêu phút học / ngày</span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={5}
                max={120}
                step={5}
                value={userProfile.dailyGoalMinutes}
                onChange={(e) => updateUserProfile({ dailyGoalMinutes: Number(e.target.value) })}
                className="w-16 rounded-xl border border-[#1E2C52] bg-[#121B33] px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-[#38D9F2]"
              />
              <span className="text-xs text-[#AAB6CC]">phút</span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#0B1020] p-3.5 border border-[#1E2C52]">
            <span className="text-[11px] text-[#AAB6CC] block mb-1.5 font-medium">Mục tiêu thẻ SRS / ngày</span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={5}
                max={100}
                step={5}
                value={userProfile.dailyCardsTarget}
                onChange={(e) => updateUserProfile({ dailyCardsTarget: Number(e.target.value) })}
                className="w-16 rounded-xl border border-[#1E2C52] bg-[#121B33] px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-[#38D9F2]"
              />
              <span className="text-xs text-[#AAB6CC]">thẻ</span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#0B1020] p-3.5 border border-[#1E2C52]">
            <span className="text-[11px] text-[#AAB6CC] block mb-1.5 font-medium">Giờ thông báo</span>
            <div className="flex items-center gap-2">
              <input
                type="time"
                value={userProfile.reminderTime}
                onChange={(e) => updateUserProfile({ reminderTime: e.target.value })}
                className="rounded-xl border border-[#1E2C52] bg-[#121B33] px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-[#38D9F2]"
              />
              {!notificationGranted ? (
                <button
                  onClick={handleEnableNotification}
                  className="rounded-xl bg-gradient-to-r from-[#FFC857] to-[#FF7A90] px-3 py-1.5 text-[10px] font-black text-[#0B1020] cursor-pointer shadow"
                >
                  Bật Push
                </button>
              ) : (
                <span className="text-[10px] text-[#21C995] font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Đã bật
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Backup & Data Sync */}
      <div className="rounded-3xl border border-[#1E2C52] bg-[#121B33] p-5 shadow-lg space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <Download className="w-4 h-4 text-[#38D9F2]" />
            <span>Sao Lưu Dữ Liệu & Khôi Phục Offline</span>
          </h3>
          <span className="text-[11px] text-[#21C995] font-semibold">Tự động lưu LocalStorage & Cloud</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={exportDataJson}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8057F5] to-[#38D9F2] px-4 py-2 text-xs font-bold text-white transition hover:opacity-95 cursor-pointer shadow-md shadow-[#8057F5]/25"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Tải file sao lưu (.json)</span>
          </button>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".json"
            className="hidden"
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 rounded-xl border border-[#1E2C52] bg-[#0B1020] px-4 py-2 text-xs font-bold text-[#AAB6CC] hover:text-white hover:border-[#38D9F2]/50 transition cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#38D9F2]" />
            <span>Khôi phục từ file</span>
          </button>

          <button
            onClick={() => {
              if (confirm('Khôi phục toàn bộ ứng dụng về trạng thái mặc định ban đầu?')) {
                resetAllToDefault();
              }
            }}
            className="flex items-center gap-1 rounded-xl border border-[#1E2C52] px-3 py-2 text-xs font-medium text-[#7483A3] hover:text-[#FF7A90] hover:border-[#FF7A90]/40 transition cursor-pointer ml-auto"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Đặt lại mặc định</span>
          </button>
        </div>

        {importStatus && (
          <div className="rounded-2xl bg-[#0B1020] p-3 text-xs text-[#21C995] border border-[#21C995]/30">
            {importStatus}
          </div>
        )}
      </div>
    </div>
  );
};
