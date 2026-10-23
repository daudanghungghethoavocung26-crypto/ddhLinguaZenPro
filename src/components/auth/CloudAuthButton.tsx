import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import {
  Cloud,
  CloudCheck,
  CloudUpload,
  CloudDownload,
  LogOut,
  RefreshCw,
  Sparkles,
  Flame,
  BookOpen,
  Check,
  AlertCircle,
} from 'lucide-react';

export const CloudAuthButton: React.FC = () => {
  const {
    firebaseUser,
    isCloudSyncing,
    lastCloudSync,
    cloudSyncError,
    loginWithGoogle,
    logoutGoogle,
    pushLocalToCloud,
    pullFromCloudStorage,
    userProfile,
    flashcards,
  } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [syncSuccessMsg, setSyncSuccessMsg] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleManualPush = async () => {
    const ok = await pushLocalToCloud();
    if (ok) {
      setSyncSuccessMsg('Đã đẩy toàn bộ Streak & Từ vựng lên Cloud!');
      setTimeout(() => setSyncSuccessMsg(null), 3000);
    }
  };

  const handleManualPull = async () => {
    const ok = await pullFromCloudStorage();
    if (ok) {
      setSyncSuccessMsg('Đã tải dữ liệu mới nhất từ Cloud về thiết bị!');
      setTimeout(() => setSyncSuccessMsg(null), 3000);
    }
  };

  if (!firebaseUser) {
    return (
      <button
        onClick={loginWithGoogle}
        disabled={isCloudSyncing}
        className="group relative flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:border-emerald-400 hover:bg-slate-800 hover:shadow-lg hover:shadow-emerald-500/10 transition cursor-pointer disabled:opacity-50"
        title="Đăng nhập Google để đồng bộ Streak và Từ vựng lên Cloud Firestore"
      >
        {isCloudSyncing ? (
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
        ) : (
          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
        )}
        <span className="hidden sm:inline">Đăng nhập</span>
        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-500/30">
          Cloud
        </span>
      </button>
    );
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Logged in Button trigger */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/90 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-emerald-500/50 hover:bg-slate-800 transition cursor-pointer"
        title="Quản lý tài khoản và đồng bộ Cloud"
      >
        {/* User Avatar */}
        {firebaseUser.photoURL ? (
          <img
            src={firebaseUser.photoURL}
            alt={firebaseUser.displayName || 'User'}
            className="w-5 h-5 rounded-full border border-emerald-500/50 object-cover"
          />
        ) : (
          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 text-[10px] font-bold text-slate-950">
            {(firebaseUser.displayName || firebaseUser.email || 'U')[0].toUpperCase()}
          </div>
        )}

        {/* Display name */}
        <span className="max-w-[85px] sm:max-w-[110px] truncate text-slate-200 font-semibold text-xs">
          {firebaseUser.displayName?.split(' ')[0] || firebaseUser.email?.split('@')[0]}
        </span>

        {/* Cloud Sync Status Icon */}
        <div className="flex items-center">
          {isCloudSyncing ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
          ) : (
            <span
              className="flex items-center text-emerald-400"
              title={lastCloudSync ? `Đã đồng bộ lúc ${lastCloudSync}` : 'Cloud Firestore đã kết nối'}
            >
              <CloudCheck className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      </button>

      {/* Cloud Account & Sync Dropdown Modal */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-72 sm:w-80 rounded-2xl border border-slate-800 bg-slate-950/95 p-4 shadow-2xl backdrop-blur-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
          {/* Header User info */}
          <div className="flex items-center gap-3 border-b border-slate-800/80 pb-3">
            {firebaseUser.photoURL ? (
              <img
                src={firebaseUser.photoURL}
                alt="Avatar"
                className="w-10 h-10 rounded-full border-2 border-emerald-500/40 shadow-sm"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-emerald-500 to-cyan-500 text-sm font-bold text-slate-950">
                {(firebaseUser.displayName || firebaseUser.email || 'U')[0].toUpperCase()}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-bold text-white truncate">
                  {firebaseUser.displayName || 'Học viên Đậu Language'}
                </p>
                <span className="rounded bg-emerald-500/10 px-1 py-0.2 text-[9px] font-bold text-emerald-400 border border-emerald-500/30">
                  Google
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate">{firebaseUser.email}</p>
            </div>
          </div>

          {/* Sync Stats Cards */}
          <div className="grid grid-cols-2 gap-2 my-3">
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-2.5">
              <div className="flex items-center gap-1.5 text-xs text-amber-400 font-semibold mb-1">
                <Flame className="w-3.5 h-3.5 fill-amber-400" />
                Chuỗi Streak
              </div>
              <p className="text-lg font-black text-white">{userProfile.streak} ngày</p>
              <p className="text-[10px] text-slate-400">Đã bảo lưu trên Cloud</p>
            </div>

            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-2.5">
              <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-semibold mb-1">
                <BookOpen className="w-3.5 h-3.5" />
                Kho từ vựng
              </div>
              <p className="text-lg font-black text-white">{flashcards.length} từ</p>
              <p className="text-[10px] text-slate-400">SM-2 Spaced Repetition</p>
            </div>
          </div>

          {/* Sync status info */}
          <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-2.5 mb-3 text-xs">
            <div className="flex items-center justify-between text-slate-300">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                Trạng thái Cloud:
              </span>
              <span className="font-semibold text-emerald-400 flex items-center gap-1">
                {isCloudSyncing ? 'Đang đồng bộ...' : 'Đã kết nối'}
              </span>
            </div>
            {lastCloudSync && (
              <p className="text-[11px] text-slate-400 mt-1">Đồng bộ gần nhất: {lastCloudSync}</p>
            )}
            {cloudSyncError && (
              <div className="mt-2 flex items-start gap-1.5 text-[11px] text-rose-400 bg-rose-500/10 p-1.5 rounded-lg border border-rose-500/20">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{cloudSyncError}</span>
              </div>
            )}
            {syncSuccessMsg && (
              <div className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-300 bg-emerald-500/10 p-1.5 rounded-lg border border-emerald-500/20">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{syncSuccessMsg}</span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="space-y-1.5 border-t border-slate-800/80 pt-3">
            <button
              onClick={handleManualPush}
              disabled={isCloudSyncing}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 py-2 px-3 text-xs font-bold text-white shadow-md shadow-emerald-950 transition cursor-pointer disabled:opacity-50"
            >
              {isCloudSyncing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CloudUpload className="w-3.5 h-3.5" />
              )}
              Đẩy dữ liệu hiện tại lên Cloud
            </button>

            <button
              onClick={handleManualPull}
              disabled={isCloudSyncing}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 py-2 px-3 text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer disabled:opacity-50"
            >
              <CloudDownload className="w-3.5 h-3.5 text-cyan-400" />
              Tải dữ liệu mới nhất từ Cloud
            </button>

            <button
              onClick={() => {
                logoutGoogle();
                setIsOpen(false);
              }}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-800/80 hover:border-rose-500/30 hover:bg-rose-500/10 py-1.5 px-3 text-xs font-medium text-slate-400 hover:text-rose-400 transition cursor-pointer mt-1"
            >
              <LogOut className="w-3.5 h-3.5" />
              Đăng xuất khỏi thiết bị này
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
