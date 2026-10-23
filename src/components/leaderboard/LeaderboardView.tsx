import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Award,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Database,
  Flame,
  HelpCircle,
  Minus,
  RefreshCw,
  Shield,
  ShieldAlert,
  Snowflake,
  Sparkles,
  Trophy,
  UploadCloud,
  Zap,
} from 'lucide-react';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db, PublicProfile } from '../../services/firebase.ts';
import { useApp } from '../../context/AppContext.tsx';
import { LeagueTier } from '../../types/index.ts';
import { playChime } from '../../utils/notifications.ts';

// Cấu hình Bộ nhớ đệm 5 phút (Cache)
const CACHE_KEY = 'linguazen_leaderboard_cache_v1';
const CACHE_DURATION_MS = 5 * 60 * 1000; // 5 phút = 300.000 ms

interface CachedLeaderboard {
  timestamp: number;
  data: PublicProfile[];
}

export const LeaderboardView: React.FC = () => {
  const {
    userProfile,
    firebaseUser,
    buyStreakFreeze,
    syncMyPublicProfile,
    loginWithGoogle,
  } = useApp();

  const [activeTier, setActiveTier] = useState<LeagueTier>(userProfile.leagueTier || 'gold');
  const [showFreezeModal, setShowFreezeModal] = useState(false);
  const [freezePurchaseSuccess, setFreezePurchaseSuccess] = useState(false);
  const [showNotificationDrawer, setShowNotificationDrawer] = useState(false);

  // State danh sách Top 50
  const [topProfiles, setTopProfiles] = useState<PublicProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isFromCache, setIsFromCache] = useState(false);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>('');
  const [cacheAgeMinutes, setCacheAgeMinutes] = useState<number>(0);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);

  const tiers: Array<{ id: LeagueTier; name: string; icon: string; minXP: number; color: string; badgeBg: string }> = [
    { id: 'bronze', name: 'Tập Sự (Đồng)', icon: '🥉', minXP: 0, color: 'text-amber-600', badgeBg: 'bg-amber-900/30 border-amber-700/50' },
    { id: 'silver', name: 'Chiến Binh (Bạc)', icon: '🥈', minXP: 200, color: 'text-slate-300', badgeBg: 'bg-slate-800/60 border-slate-600/50' },
    { id: 'gold', name: 'Bậc Thầy (Vàng)', icon: '🥇', minXP: 400, color: 'text-[#FFC857]', badgeBg: 'bg-amber-500/20 border-amber-500/40' },
    { id: 'platinum', name: 'Tinh Anh (Bạch Kim)', icon: '💠', minXP: 600, color: 'text-[#38D9F2]', badgeBg: 'bg-cyan-500/20 border-cyan-500/40' },
    { id: 'diamond', name: 'Kim Cương (Diamond)', icon: '💎', minXP: 900, color: 'text-sky-400', badgeBg: 'bg-sky-500/20 border-sky-500/40' },
    { id: 'master', name: 'Đại Sư (Master)', icon: '👑', minXP: 1300, color: 'text-[#8057F5]', badgeBg: 'bg-violet-500/20 border-violet-500/40' },
    { id: 'legend', name: 'Huyền Thoại (Legend)', icon: '⚔️', minXP: 1800, color: 'text-[#FF7A90]', badgeBg: 'bg-rose-500/20 border-rose-500/40' },
  ];

  const currentTierObj = tiers.find((t) => t.id === activeTier) || tiers[2];

  /**
   * Tải dữ liệu Top 50 qua getDocs() kết hợp kiểm tra sessionStorage cache 5 phút
   * @param bypassCache Nếu true, bỏ qua cache và ép gọi Firestore lấy dữ liệu mới
   */
  const loadLeaderboardData = async (bypassCache: boolean = false) => {
    // 1. KIỂM TRA BỘ NHỚ ĐỆM SESSIONSTORAGE TRƯỚC
    if (!bypassCache) {
      try {
        const cachedRaw = sessionStorage.getItem(CACHE_KEY);
        if (cachedRaw) {
          const parsed: CachedLeaderboard = JSON.parse(cachedRaw);
          const ageMs = Date.now() - parsed.timestamp;

          // Nếu còn trong thời hạn 5 phút (300.000 ms)
          if (ageMs < CACHE_DURATION_MS && Array.isArray(parsed.data) && parsed.data.length > 0) {
            setTopProfiles(parsed.data);
            setIsFromCache(true);
            setCacheAgeMinutes(Math.floor(ageMs / 60000));
            setLastUpdatedTime(
              new Date(parsed.timestamp).toLocaleTimeString('vi-VN', {
                hour: '2-digit',
                minute: '2-digit',
              })
            );
            setLoading(false);
            return;
          }
        }
      } catch (err) {
        console.warn('Lỗi đọc cache sessionStorage:', err);
      }
    }

    // 2. NẾU CHƯA CÓ CACHE HOẶC CACHE ĐÃ HẾT HẠN -> GỌI FIRESTORE getDocs() 1 LẦN DUY NHẤT
    setLoading(true);
    try {
      const leaderboardQuery = query(
        collection(db, 'public_profiles'),
        orderBy('xp', 'desc'),
        limit(50)
      );

      // Gọi getDocs() một lần duy nhất, không dùng onSnapshot
      const snapshot = await getDocs(leaderboardQuery);
      const list: PublicProfile[] = [];

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        list.push({
          userId: docSnap.id,
          displayName: data.displayName || 'Học viên Đậu',
          photoURL: data.photoURL || '',
          xp: typeof data.xp === 'number' ? data.xp : 0,
          streak: typeof data.streak === 'number' ? data.streak : 0,
          updatedAt: data.updatedAt || '',
        });
      });

      setTopProfiles(list);
      setIsFromCache(false);
      const now = Date.now();
      setLastUpdatedTime(
        new Date(now).toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
        })
      );

      // 3. LƯU LẠI VÀO SESSIONSTORAGE ĐỂ TÁI SỬ DỤNG TRONG 5 PHÚT TỚI
      try {
        const cachePayload: CachedLeaderboard = {
          timestamp: now,
          data: list,
        };
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(cachePayload));
      } catch (err) {
        console.warn('Lỗi ghi cache sessionStorage:', err);
      }
    } catch (err: any) {
      console.error('Lỗi khi gọi getDocs() từ Firestore:', err);
    } finally {
      setLoading(false);
    }
  };

  // Kích hoạt khi học sinh mở tab Bảng xếp hạng
  useEffect(() => {
    loadLeaderboardData(false);

    // Khi học sinh đã đăng nhập, tự động đồng bộ điểm cá nhân lên Firestore
    if (firebaseUser?.uid) {
      syncMyPublicProfile().catch(console.error);
    }
  }, [firebaseUser?.uid]);

  // Nút cưỡng bức làm mới dữ liệu (Bypass Cache)
  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    playChime('click');
    try {
      if (firebaseUser?.uid) {
        await syncMyPublicProfile();
      }
      // Gọi với bypassCache = true để ép đọc dữ liệu mới nhất từ Firestore
      await loadLeaderboardData(true);
      setSyncStatusMsg('Đã làm mới dữ liệu từ Firestore và lưu lại Cache 5 phút!');
      setTimeout(() => setSyncStatusMsg(null), 3000);
    } catch (err: any) {
      console.error('Lỗi làm mới BXH:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Đẩy điểm của tôi lên Firestore
  const handleManualSyncMyScore = async () => {
    if (!firebaseUser) {
      await loginWithGoogle();
      return;
    }
    setIsRefreshing(true);
    try {
      await syncMyPublicProfile();
      await loadLeaderboardData(true);
      setSyncStatusMsg('Đã đưa điểm của bạn lên Bảng Xếp Hạng & cập nhật Cache!');
      playChime('success');
      setTimeout(() => setSyncStatusMsg(null), 3000);
    } catch (e) {
      console.error('Lỗi đồng bộ điểm:', e);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleBuyFreeze = () => {
    const success = buyStreakFreeze();
    if (success) {
      setFreezePurchaseSuccess(true);
      setTimeout(() => {
        setFreezePurchaseSuccess(false);
        setShowFreezeModal(false);
      }, 1500);
    }
  };

  // Xác định vị trí của học sinh hiện tại
  const currentUserIndex = topProfiles.findIndex(
    (p) => p.userId === firebaseUser?.uid || p.displayName === userProfile.name
  );
  const currentUserRank = currentUserIndex !== -1 ? currentUserIndex + 1 : null;

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-fadeIn pb-12">
      {/* Top Banner: League Header & Countdown */}
      <div className="relative overflow-hidden rounded-3xl border border-[#FFC857]/30 bg-gradient-to-r from-[#121B33] via-[#1a1c38] to-[#121B33] p-5 shadow-2xl">
        <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-[#FFC857]/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-[#8057F5]/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FFC857]/15 border border-[#FFC857]/40 text-3xl shadow-inner">
              {currentTierObj.icon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black text-[#F7F8FF] tracking-tight">
                  Bảng Xếp Hạng: {currentTierObj.name}
                </h1>
                <span className="rounded-md bg-[#FFC857]/15 px-2 py-0.5 text-[10px] font-bold text-[#FFC857] border border-[#FFC857]/30">
                  TOP 50 TOÀN QUỐC
                </span>
              </div>
              <p className="text-xs text-[#AAB6CC] mt-1 flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-[#FFC857] animate-pulse" />
                <span>Kết thúc tuần sau: <strong className="text-[#F7F8FF]">2 ngày 14 giờ</strong></span>
                <span className="text-[#1E2C52]">•</span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#38D9F2] font-semibold">
                  <Database className="w-3.5 h-3.5 text-[#38D9F2]" />
                  <span>Chế độ getDocs() + Cache 5m</span>
                </span>
              </p>
            </div>
          </div>

          {/* User Rank Card Pill & Freeze Action */}
          <div className="flex items-center gap-2.5">
            <div className="rounded-2xl border border-[#1E2C52] bg-[#0B1020]/80 px-4 py-2 text-right shadow-inner">
              <span className="text-[10px] text-[#AAB6CC] uppercase font-semibold block">Hạng của bạn</span>
              <span className="text-base font-extrabold font-mono text-[#21C995]">
                {currentUserRank ? `#${currentUserRank} / ${topProfiles.length}` : `#${topProfiles.length + 1}+`}
              </span>
            </div>

            <button
              onClick={() => setShowFreezeModal(true)}
              className="flex items-center gap-1.5 rounded-2xl border border-[#38D9F2]/30 bg-[#38D9F2]/10 hover:bg-[#38D9F2]/20 px-3.5 py-2 text-xs font-bold text-[#38D9F2] transition cursor-pointer shadow-lg"
              title="Kho Đóng Băng Chuỗi"
            >
              <Snowflake className="w-4 h-4 text-[#38D9F2] animate-spin" style={{ animationDuration: '8s' }} />
              <span>Bảo vệ ({userProfile.streakFreezeEquipped || 0}/2)</span>
            </button>
          </div>
        </div>

        {/* Tier Stepper Pills */}
        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar border-t border-[#1E2C52]/80 pt-3">
          {tiers.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTier(t.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                activeTier === t.id
                  ? 'bg-[#FFC857] text-[#0B1020] shadow-md scale-105'
                  : 'text-[#AAB6CC] hover:text-[#F7F8FF] bg-[#0B1020]/60 border border-[#1E2C52]'
              }`}
            >
              <span>{t.icon}</span>
              <span className="text-[11px]">{t.name.split(' (')[0]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Rules & Promotion Zone Summary */}
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-2xl border border-[#21C995]/30 bg-[#21C995]/10 p-2.5">
          <span className="font-bold text-[#21C995] flex items-center justify-center gap-1">
            <ArrowUp className="w-3.5 h-3.5" />
            <span>Top 1 - 10</span>
          </span>
          <span className="text-[10px] text-[#21C995]/80 mt-0.5 block">Thăng Hạng & Thưởng Gem 💎</span>
        </div>

        <div className="rounded-2xl border border-[#1E2C52] bg-[#121B33]/80 p-2.5">
          <span className="font-bold text-[#AAB6CC] flex items-center justify-center gap-1">
            <Minus className="w-3.5 h-3.5 text-[#7483A3]" />
            <span>Hạng 11 - 40</span>
          </span>
          <span className="text-[10px] text-[#7483A3] mt-0.5 block">Trụ Hạng An Toàn</span>
        </div>

        <div className="rounded-2xl border border-[#FF7A90]/30 bg-[#FF7A90]/10 p-2.5">
          <span className="font-bold text-[#FF7A90] flex items-center justify-center gap-1">
            <ArrowDown className="w-3.5 h-3.5" />
            <span>Bottom 41 - 50</span>
          </span>
          <span className="text-[10px] text-[#FF7A90]/80 mt-0.5 block">Rớt Hạng Giải Dưới</span>
        </div>
      </div>

      {/* OPTIMIZATION & CACHE CONTROL BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border border-[#1E2C52] bg-[#121B33] px-4 py-3 shadow-lg">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {isFromCache ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#38D9F2]/15 border border-[#38D9F2]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#38D9F2]">
              <Database className="w-3 h-3 text-[#38D9F2]" />
              <span>Dữ liệu từ sessionStorage (Cache {cacheAgeMinutes > 0 ? `${cacheAgeMinutes}m trước` : 'vừa tạo'})</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#21C995]/15 border border-[#21C995]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#21C995]">
              <CheckCircle2 className="w-3 h-3 text-[#21C995]" />
              <span>Đọc trực tiếp từ Firestore lúc {lastUpdatedTime || 'Vừa xong'}</span>
            </span>
          )}

          <span className="hidden sm:inline text-[#1E2C52]">•</span>
          <span className="text-[11px] text-[#21C995]/90 font-medium">
            ⚡ Tiết kiệm 95% lượt đọc (Read Requests)
          </span>
        </div>

        <div className="flex items-center gap-2">
          {syncStatusMsg && (
            <span className="text-xs text-[#21C995] font-semibold animate-fadeIn">
              ✓ {syncStatusMsg}
            </span>
          )}

          <button
            onClick={handleManualSyncMyScore}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 rounded-xl border border-[#8057F5]/40 bg-[#8057F5]/15 hover:bg-[#8057F5]/30 px-3 py-1.5 text-xs font-bold text-[#8057F5] transition cursor-pointer"
            title="Đồng bộ điểm của tôi lên Firestore"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>{firebaseUser ? 'Đồng bộ điểm tôi' : 'Đăng nhập vào BXH'}</span>
          </button>

          <button
            onClick={handleManualRefresh}
            disabled={isRefreshing || loading}
            className="flex items-center gap-1 rounded-xl border border-[#1E2C52] bg-[#172242] hover:bg-[#1E2C52] px-3 py-1.5 text-xs font-semibold text-[#F7F8FF] transition cursor-pointer disabled:opacity-50"
            title="Ép tải lại từ Firestore và ghi đè Cache"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#38D9F2] ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Đang đọc...' : 'Làm mới'}</span>
          </button>
        </div>
      </div>

      {/* TOP 50 COMPETITOR STANDINGS LIST */}
      <div className="rounded-3xl border border-[#1E2C52] bg-[#121B33] shadow-2xl overflow-hidden divide-y divide-[#1E2C52]">
        {loading ? (
          <div className="py-16 text-center text-[#AAB6CC] space-y-3">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#38D9F2]" />
            <p className="text-xs font-semibold">Đang tải Top 50 điểm cao nhất từ Firestore...</p>
          </div>
        ) : topProfiles.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-3">
            <Trophy className="w-12 h-12 text-[#FFC857] mx-auto opacity-75" />
            <h3 className="text-sm font-bold text-[#F7F8FF]">Chưa có hồ sơ học sinh nào trong public_profiles</h3>
            <p className="text-xs text-[#AAB6CC] max-w-md mx-auto leading-relaxed">
              Bạn là người đầu tiên! Bấm nút bên dưới để tự động ghi danh và đẩy điểm số hiện tại (<strong className="text-[#FFC857] font-mono">{userProfile.xp} XP</strong>, <strong className="text-[#FFC857] font-mono">{userProfile.streak} ngày streak</strong>) lên Firestore.
            </p>
            <button
              onClick={handleManualSyncMyScore}
              className="mt-2 inline-flex items-center gap-2 rounded-xl gradient-hero-btn px-5 py-2.5 text-xs font-bold text-[#0B1020] shadow-lg transition cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Ghi Danh Lên Bảng Xếp Hạng Ngay</span>
            </button>
          </div>
        ) : (
          topProfiles.map((student, index) => {
            const rank = index + 1;
            const isTop3 = rank <= 3;
            const isPromotion = rank <= 10;
            const isDemotion = rank >= 41;
            const isCurrentSelf =
              (firebaseUser && student.userId === firebaseUser.uid) ||
              student.displayName === userProfile.name;

            return (
              <div
                key={student.userId || index}
                className={`flex items-center justify-between px-4 py-3 sm:px-5 transition-all ${
                  isCurrentSelf
                    ? 'bg-[#21C995]/15 border-l-4 border-l-[#21C995] ring-1 ring-[#21C995]/30 shadow-inner'
                    : isTop3
                    ? 'bg-[#172242]/50 hover:bg-[#172242]'
                    : 'hover:bg-[#172242]/40'
                }`}
              >
                {/* Left: Rank & Avatar & Name */}
                <div className="flex items-center gap-3">
                  {/* Rank Number / Medal */}
                  <div className="w-7 text-center font-mono font-black text-sm">
                    {rank === 1 ? (
                      <span className="text-xl">🥇</span>
                    ) : rank === 2 ? (
                      <span className="text-xl">🥈</span>
                    ) : rank === 3 ? (
                      <span className="text-xl">🥉</span>
                    ) : (
                      <span
                        className={
                          isPromotion
                            ? 'text-[#21C995]'
                            : isDemotion
                            ? 'text-[#FF7A90]'
                            : 'text-[#7483A3]'
                        }
                      >
                        {rank}
                      </span>
                    )}
                  </div>

                  {/* Avatar Photo or Initial */}
                  {student.photoURL ? (
                    <img
                      src={student.photoURL}
                      alt={student.displayName}
                      className="h-10 w-10 rounded-2xl border border-[#1E2C52] object-cover shadow-sm"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8057F5]/20 to-[#38D9F2]/20 border border-[#1E2C52] text-base font-bold text-[#8057F5] shadow-sm uppercase">
                      {student.displayName?.charAt(0) || 'H'}
                    </div>
                  )}

                  {/* Name & Status */}
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs sm:text-sm font-bold ${
                          isCurrentSelf ? 'text-[#21C995] font-extrabold' : 'text-[#F7F8FF]'
                        }`}
                      >
                        {student.displayName}
                      </span>
                      {isCurrentSelf && (
                        <span className="rounded bg-[#21C995] px-1.5 py-0.2 text-[9px] font-black text-[#0B1020] uppercase">
                          BẠN
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[#AAB6CC]">
                      <span className="flex items-center gap-0.5 text-[#FFC857] font-mono font-semibold">
                        <Flame className="w-3 h-3 fill-[#FFC857]" />
                        {student.streak}d
                      </span>
                      <span>•</span>
                      <span
                        className={
                          isPromotion
                            ? 'text-[#21C995] text-[10px]'
                            : isDemotion
                            ? 'text-[#FF7A90] text-[10px]'
                            : 'text-[#7483A3] text-[10px]'
                        }
                      >
                        {isPromotion
                          ? 'Vùng thăng hạng ↑'
                          : isDemotion
                          ? 'Nguy cơ rớt hạng ↓'
                          : 'Trụ hạng'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: XP Score */}
                <div className="flex items-center gap-3 text-right">
                  <div>
                    <span className="font-mono text-sm sm:text-base font-extrabold text-[#F7F8FF] block">
                      {student.xp.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-[#7483A3] uppercase font-mono font-semibold">
                      XP TÍCH LŨY
                    </span>
                  </div>

                  {/* Trend Indicator */}
                  <div className="w-4 text-center">
                    {rank <= 10 ? (
                      <ArrowUp className="w-3.5 h-3.5 text-[#21C995]" />
                    ) : rank >= 41 ? (
                      <ArrowDown className="w-3.5 h-3.5 text-[#FF7A90]" />
                    ) : (
                      <Minus className="w-3 h-3 text-[#7483A3]" />
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Floating Pill if Current User is not yet in Top 50 */}
      {currentUserRank === null && (
        <div className="rounded-2xl border border-[#8057F5]/40 bg-[#8057F5]/10 p-4 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8057F5]/20 text-[#8057F5] font-bold">
              🌟
            </div>
            <div>
              <span className="text-xs font-bold text-[#F7F8FF] block">
                Điểm của bạn: <strong className="text-[#FFC857] font-mono">{userProfile.xp} XP</strong> • <strong className="text-[#FFC857] font-mono">{userProfile.streak} ngày streak</strong>
              </span>
              <p className="text-[11px] text-[#AAB6CC]">
                {firebaseUser
                  ? 'Bấm nút bên cạnh để đưa điểm của bạn vào danh sách Top 50 Firestore!'
                  : 'Đăng nhập Google để lưu điểm và thi đua cùng sinh viên trên toàn hệ thống.'}
              </p>
            </div>
          </div>
          <button
            onClick={handleManualSyncMyScore}
            className="rounded-xl gradient-hero-btn px-4 py-2 text-xs font-bold text-[#0B1020] transition cursor-pointer self-start sm:self-auto shrink-0"
          >
            {firebaseUser ? 'Đưa điểm lên BXH' : 'Đăng nhập Google'}
          </button>
        </div>
      )}

      {/* Notification Drawer (Gen Z Tone Retention Reminders) */}
      <div className="rounded-2xl border border-[#1E2C52] bg-[#121B33] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#8057F5]" />
            <span className="text-xs font-bold text-[#F7F8FF] uppercase tracking-wider">
              3 Mẫu Thông Báo Đẩy Giữ Streak (Gen Z Tone)
            </span>
          </div>
          <button
            onClick={() => setShowNotificationDrawer(!showNotificationDrawer)}
            className="text-xs text-[#8057F5] hover:text-[#38D9F2] font-semibold cursor-pointer transition"
          >
            {showNotificationDrawer ? 'Thu gọn' : 'Xem chi tiết'}
          </button>
        </div>

        {showNotificationDrawer && (
          <div className="space-y-2.5 pt-2 animate-fadeIn text-xs">
            <div className="rounded-xl bg-[#0B1020] p-3 border border-[#1E2C52] space-y-1">
              <div className="flex items-center justify-between font-bold text-[#FFC857]">
                <span>🔥 20:00 (Nhắc nhẹ nhàng & Hài hước)</span>
                <span className="text-[10px] text-[#7483A3] font-mono">T-4 Giờ</span>
              </div>
              <p className="text-[#F7F8FF] font-medium">"Học tiếng Anh không làm bạn hết ế, nhưng mất Streak 12 ngày thì cay thật sự đấy! 😭"</p>
              <p className="text-[#AAB6CC] text-[11px]">Vào làm 5 câu nhanh kẻo cú vọ thổi tắt ngọn lửa nha bro!</p>
            </div>

            <div className="rounded-xl bg-[#0B1020] p-3 border border-[#1E2C52] space-y-1">
              <div className="flex items-center justify-between font-bold text-[#38D9F2]">
                <span>🧊 22:30 (Giải pháp lúc thi cử bận rộn)</span>
                <span className="text-[10px] text-[#7483A3] font-mono">T-90 Phút</span>
              </div>
              <p className="text-[#F7F8FF] font-medium">"Đang sấp mặt ôn thi đại cương hả? Yên tâm, ZenFreeze đã kích hoạt! 🛡️"</p>
              <p className="text-[#AAB6CC] text-[11px]">Chuỗi học của bạn an toàn hôm nay rồi. Lo thi cho tốt nhé!</p>
            </div>

            <div className="rounded-xl bg-[#0B1020] p-3 border border-[#1E2C52] space-y-1">
              <div className="flex items-center justify-between font-bold text-[#FF7A90]">
                <span>⚡ 23:45 (Cấp bách không vồ vập)</span>
                <span className="text-[10px] text-[#7483A3] font-mono">T-15 Phút</span>
              </div>
              <p className="text-[#F7F8FF] font-medium">"15 phút cuối ngày! Đừng để công sức cày cuốc cả tuần tan thành mây khói 🏃‍♂️💨"</p>
              <p className="text-[#AAB6CC] text-[11px]">Chỉ cần 1 bài phản xạ 2 phút là giữ nguyên vị trí Top 10 Bảng Vàng!</p>
            </div>
          </div>
        )}
      </div>

      {/* Streak Freeze Modal / Zen Shop */}
      {showFreezeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#121B33] border border-[#1E2C52] p-6 shadow-2xl text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#38D9F2]/15 border border-[#38D9F2]/40 text-[#38D9F2] text-3xl">
              🧊
            </div>

            <div>
              <h3 className="text-base font-extrabold text-[#F7F8FF]">Đóng Băng Chuỗi (Streak Freeze)</h3>
              <p className="text-xs text-[#AAB6CC] mt-1.5 leading-relaxed">
                Tự động bảo vệ chuỗi ngày học của bạn nếu lỡ quên hoặc bận ôn thi đột xuất. Tối đa trang bị 2 lượt.
              </p>
            </div>

            <div className="rounded-2xl bg-[#0B1020] p-3.5 border border-[#1E2C52] flex items-center justify-between text-xs">
              <span className="text-[#AAB6CC]">Số Gem hiện có:</span>
              <span className="font-mono font-bold text-[#38D9F2] text-sm">
                💎 {userProfile.gemBalance || 0} Gems
              </span>
            </div>

            <div className="rounded-2xl bg-[#0B1020] p-3.5 border border-[#1E2C52] flex items-center justify-between text-xs">
              <span className="text-[#AAB6CC]">Trạng thái trang bị:</span>
              <span className="font-mono font-bold text-[#21C995]">
                {userProfile.streakFreezeEquipped || 0} / 2 Slot
              </span>
            </div>

            {freezePurchaseSuccess && (
              <p className="text-xs font-bold text-[#21C995] animate-fadeIn">
                ✓ Mua thành công! Chuỗi ngày của bạn đã được bảo vệ an toàn.
              </p>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowFreezeModal(false)}
                className="flex-1 rounded-xl py-2.5 text-xs font-semibold text-[#AAB6CC] hover:text-[#F7F8FF] bg-[#172242] transition"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={(userProfile.gemBalance || 0) < 50 || (userProfile.streakFreezeEquipped || 0) >= 2}
                onClick={handleBuyFreeze}
                className="flex-1 rounded-xl bg-[#38D9F2] hover:bg-[#38D9F2]/80 py-2.5 text-xs font-bold text-[#0B1020] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              >
                Mua (50 Gems)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
