import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Flame,
  Star,
  Calendar,
  Search,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Check,
  Copy,
  AlertCircle,
  LogIn,
  Filter,
  TrendingUp,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Database,
} from 'lucide-react';
import {
  fetchRealStudents,
  getStudentsTotalCount,
  RealStudent,
} from '../../services/firebase.ts';
import { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';
import { useApp } from '../../context/AppContext.tsx';
import { getTodayDateString } from '../../utils/srsEngine.ts';
import { playChime } from '../../utils/notifications.ts';

const ADMIN_EMAIL = 'daudanghung27@gmail.com';
const PAGE_SIZE = 20;

export const RealStudentsManager: React.FC = () => {
  const { userProfile, isAdmin, firebaseUser, loginWithGoogle } = useApp();

  const [students, setStudents] = useState<RealStudent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'xp' | 'streak' | 'recent'>('streak');
  const [lastFetchedTime, setLastFetchedTime] = useState<string>('');
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [totalStudentsCount, setTotalStudentsCount] = useState<number>(0);
  // Cursor history: cursorHistory[0] = null (page 1), cursorHistory[1] = lastDoc of page 1 (for page 2), etc.
  const [cursorHistory, setCursorHistory] = useState<Array<QueryDocumentSnapshot<DocumentData> | null>>([null]);

  // Check if current user is the authorized Admin
  const isAuthorized = Boolean(
    isAdmin ||
    firebaseUser?.email?.toLowerCase() === ADMIN_EMAIL ||
    userProfile.email?.toLowerCase() === ADMIN_EMAIL
  );

  /**
   * Tải học sinh theo từng trang sử dụng limit(20) và startAfter()
   */
  const loadStudentsPage = async (
    pageToLoad: number,
    startAfterDoc: QueryDocumentSnapshot<DocumentData> | null
  ) => {
    if (!isAuthorized) return;
    setLoading(true);
    setError(null);
    try {
      const result = await fetchRealStudents(PAGE_SIZE, startAfterDoc);
      if (result) {
        setStudents(result.students);
        setHasMore(result.hasMore);
        setCurrentPage(pageToLoad);

        // Lưu cursor của trang hiện tại để trang sau có thể sử dụng
        if (result.lastDoc) {
          setCursorHistory((prev) => {
            const next = [...prev];
            next[pageToLoad] = result.lastDoc;
            return next;
          });
        }

        const nowStr = new Date().toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        setLastFetchedTime(nowStr);
      }
    } catch (err: any) {
      console.error('Lỗi khi tải danh sách học sinh từ Firestore:', err);
      setError(
        err?.message?.includes('permission-denied')
          ? 'Quyền truy cập bị từ chối trên Firestore Rules. Vui lòng đảm bảo đã đăng nhập bằng tài khoản Admin: ' + ADMIN_EMAIL
          : err?.message || 'Không thể kết nối đến Firestore. Vui lòng thử lại.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Khởi động trang 1 và đếm tổng số lượng học sinh
  useEffect(() => {
    if (isAuthorized) {
      loadStudentsPage(1, null);
      getStudentsTotalCount()
        .then((cnt) => {
          if (cnt > 0) setTotalStudentsCount(cnt);
        })
        .catch(console.warn);
    }
  }, [isAuthorized]);

  // Xử lý chuyển sang trang sau (Next Page)
  const handleNextPage = async () => {
    if (!hasMore || loading) return;
    const nextPage = currentPage + 1;
    const cursor = cursorHistory[currentPage]; // lastDoc của trang hiện tại
    playChime('click');
    await loadStudentsPage(nextPage, cursor);
  };

  // Xử lý quay lại trang trước (Prev Page)
  const handlePrevPage = async () => {
    if (currentPage <= 1 || loading) return;
    const prevPage = currentPage - 1;
    const cursor = cursorHistory[prevPage - 1]; // cursor bắt đầu trang trước
    playChime('click');
    await loadStudentsPage(prevPage, cursor);
  };

  // Nút làm mới dữ liệu
  const handleRefresh = async () => {
    playChime('click');
    setCursorHistory([null]);
    await loadStudentsPage(1, null);
    getStudentsTotalCount()
      .then((cnt) => {
        if (cnt > 0) setTotalStudentsCount(cnt);
      })
      .catch(console.warn);
  };

  // Tính toán số liệu thống kê
  const stats = useMemo(() => {
    const totalRegistered = totalStudentsCount > 0 ? totalStudentsCount : students.length;
    const today = getTodayDateString();

    const activeTodayCount = students.filter((s) => {
      if (!s.lastActiveDate) return false;
      return s.lastActiveDate.startsWith(today);
    }).length;

    const maxStreakRecord = students.length > 0 ? Math.max(...students.map((s) => s.streak || 0)) : 0;
    const totalXPAccumulated = students.reduce((acc, s) => acc + (s.xp || 0), 0);

    return {
      totalRegistered,
      activeTodayCount,
      maxStreakRecord,
      totalXPAccumulated,
    };
  }, [students, totalStudentsCount]);

  // Tìm kiếm và sắp xếp trên 20 học sinh của trang hiện tại
  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let result = students.filter((student) => {
      if (!q) return true;
      return (
        student.name.toLowerCase().includes(q) ||
        student.email.toLowerCase().includes(q) ||
        student.userId.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'streak') {
      result.sort((a, b) => b.streak - a.streak);
    } else if (sortBy === 'xp') {
      result.sort((a, b) => b.xp - a.xp);
    } else if (sortBy === 'recent') {
      result.sort((a, b) => (b.lastActiveDate || '').localeCompare(a.lastActiveDate || ''));
    }

    return result;
  }, [students, searchQuery, sortBy]);

  const handleCopyEmail = (email: string) => {
    navigator.clipboard.writeText(email);
    setCopiedEmail(email);
    playChime('click');
    setTimeout(() => setCopiedEmail(null), 2000);
  };

  // 403 ACCESS DENIED SCREEN
  if (!isAuthorized) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-slate-900/95 p-8 text-center shadow-2xl space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <span className="inline-block rounded-full bg-rose-500/20 px-3 py-1 text-xs font-mono font-bold text-rose-300 border border-rose-500/30">
            HTTP 403 FORBIDDEN
          </span>
          <h2 className="text-xl font-bold text-white tracking-tight">403 Từ Chối Truy Cập</h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
            Trang quản trị danh sách người dùng được bảo vệ bởi Firestore Security Rules. Chỉ duy nhất tài khoản Quản trị viên <strong className="text-rose-300 font-mono">{ADMIN_EMAIL}</strong> mới có quyền tải dữ liệu này.
          </p>
          <p className="text-xs text-slate-500">
            Tài khoản hiện tại: <span className="font-mono text-slate-300">{firebaseUser?.email || userProfile.email || 'Chưa đăng nhập'}</span>
          </p>
        </div>

        <div className="pt-2">
          <button
            onClick={() => loginWithGoogle()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg hover:brightness-110 transition cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Đăng Nhập Với Tài Khoản Admin Google</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 1. DASHBOARD CARDS (Thống kê tổng quan) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {/* Card 1: Tổng số học sinh đã đăng ký */}
        <div className="relative overflow-hidden rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/60 to-slate-900 p-4 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-indigo-300 uppercase tracking-wider">
              Tổng Học Sinh Hệ Thống
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white font-mono">
              {loading && stats.totalRegistered === 0 ? '...' : stats.totalRegistered}
            </span>
            <span className="text-[11px] text-slate-400">tài khoản</span>
          </div>
          <p className="mt-1 text-[10px] text-indigo-400/80">
            Phân trang 20 học sinh/lượt đọc
          </p>
        </div>

        {/* Card 2: Học sinh đang hoạt động hôm nay */}
        <div className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/60 to-slate-900 p-4 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-emerald-300 uppercase tracking-wider">
              Hoạt Động Hôm Nay (Trang này)
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white font-mono">
              {loading ? '...' : stats.activeTodayCount}
            </span>
            <span className="text-[11px] text-emerald-300">đang học</span>
          </div>
          <p className="mt-1 text-[10px] text-emerald-400/80">
            {students.length > 0
              ? `${Math.round((stats.activeTodayCount / students.length) * 100)}% tỷ lệ tham gia trong trang`
              : 'Theo dõi thời gian thực'}
          </p>
        </div>

        {/* Card 3: Kỷ lục chuỗi Streak cao nhất */}
        <div className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-950/60 to-slate-900 p-4 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-amber-300 uppercase tracking-wider">
              Streak Cao Nhất Trang
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white font-mono">
              {loading ? '...' : stats.maxStreakRecord}
            </span>
            <span className="text-[11px] text-amber-300">ngày liên tục</span>
          </div>
          <p className="mt-1 text-[10px] text-amber-400/80">Kỷ lục trong 20 học sinh này</p>
        </div>
      </div>

      {/* Error Message if any */}
      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-950/30 p-3.5 text-xs text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          <div className="flex-1 space-y-1">
            <p className="font-semibold">{error}</p>
            <p className="text-[11px] text-rose-400/80">
              Hãy chắc chắn tài khoản Google đang đăng nhập có email là <code className="font-mono text-white">{ADMIN_EMAIL}</code>.
            </p>
          </div>
          <button
            onClick={handleRefresh}
            className="rounded-lg bg-rose-500/20 border border-rose-500/40 px-2.5 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/30 cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* 2. USER TABLE CONTAINER */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 shadow-xl overflow-hidden">
        {/* Table Header Controls */}
        <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-cyan-400" />
                <span>Danh Sách Học Sinh (Phân Trang 20 Học Sinh)</span>
              </h2>
              <span className="rounded-full bg-cyan-500/20 border border-cyan-500/30 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300">
                Trang {currentPage}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Truy vấn tối ưu: <code className="text-cyan-300 font-mono">query(collection, limit(20), startAfter(doc))</code>
              {lastFetchedTime && ` • Cập nhật: ${lastFetchedTime}`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Refresh Button */}
            <button
              onClick={handleRefresh}
              disabled={loading}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition cursor-pointer disabled:opacity-50"
              title="Làm mới trang đầu"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Đang tải...' : 'Làm mới'}</span>
            </button>
          </div>
        </div>

        {/* 3. SEARCH & FILTER TOOLBAR */}
        <div className="p-3 bg-slate-950/60 border-b border-slate-800/80 flex flex-col sm:flex-row items-center gap-3 justify-between">
          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Lọc theo Tên hoặc Email trên trang này..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400 text-[11px]">Sắp xếp trang:</span>
            <div className="flex rounded-xl bg-slate-900 border border-slate-800 p-0.5">
              <button
                onClick={() => setSortBy('streak')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                  sortBy === 'streak' ? 'bg-amber-500/20 text-amber-300 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Streak 🔥
              </button>
              <button
                onClick={() => setSortBy('xp')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                  sortBy === 'xp' ? 'bg-indigo-500/20 text-indigo-300 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Điểm XP ⭐
              </button>
              <button
                onClick={() => setSortBy('recent')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                  sortBy === 'recent' ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Gần đây 🕒
              </button>
            </div>
          </div>
        </div>

        {/* 4. DATA TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Tên Học Sinh</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4 text-center">Chuỗi Streak</th>
                <th className="py-3 px-4 text-center">Điểm XP</th>
                <th className="py-3 px-4">Lần Cuối Học</th>
                <th className="py-3 px-4 text-center">Vai Trò</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 space-y-2">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-cyan-400" />
                    <p className="text-xs">Đang tải trang {currentPage} (20 học sinh) từ Firestore...</p>
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 space-y-2">
                    <Users className="w-8 h-8 mx-auto text-slate-600" />
                    <p className="text-xs font-semibold text-slate-300">
                      {searchQuery ? 'Không tìm thấy học sinh nào khớp với từ khóa lọc.' : 'Trang này chưa có dữ liệu học sinh.'}
                    </p>
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="text-[11px] text-cyan-400 hover:underline"
                      >
                        Xóa bộ lọc tìm kiếm
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => {
                  const isCurrentAdmin =
                    student.email?.toLowerCase() === ADMIN_EMAIL || student.role === 'admin';
                  const isTodayActive =
                    student.lastActiveDate === getTodayDateString();

                  return (
                    <tr
                      key={student.userId}
                      className="hover:bg-slate-800/40 transition group"
                    >
                      {/* Name & Avatar */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 border border-indigo-500/30 text-indigo-300 font-bold text-xs uppercase">
                            {student.name.charAt(0) || 'H'}
                          </div>
                          <div>
                            <span className="font-semibold text-white block">
                              {student.name}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              UID: {student.userId.slice(0, 8)}...
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 font-mono text-slate-300">
                          <span className="text-xs">{student.email}</span>
                          <button
                            onClick={() => handleCopyEmail(student.email)}
                            className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-cyan-400 transition cursor-pointer"
                            title="Sao chép email"
                          >
                            {copiedEmail === student.email ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Streak */}
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 text-xs font-bold text-amber-300 font-mono">
                          <Flame className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span>{student.streak} ngày</span>
                        </span>
                      </td>

                      {/* XP */}
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-cyan-300">
                          <Star className="w-3 h-3 fill-cyan-400 text-cyan-400" />
                          <span>{student.xp.toLocaleString()} XP</span>
                        </span>
                      </td>

                      {/* Last Active */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3 h-3 text-slate-500" />
                          <span className="text-slate-300">
                            {student.lastActiveDate || 'Chưa ghi nhận'}
                          </span>
                          {isTodayActive && (
                            <span className="rounded bg-emerald-500/20 px-1.5 py-0.2 text-[9px] font-bold text-emerald-300 border border-emerald-500/30">
                              Hôm nay
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Role Badge */}
                      <td className="py-3 px-4 text-center">
                        {isCurrentAdmin ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/20 border border-indigo-500/30 px-2 py-0.5 text-[10px] font-bold text-indigo-300">
                            <ShieldCheck className="w-3 h-3 text-indigo-400" />
                            <span>Admin</span>
                          </span>
                        ) : (
                          <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-400 border border-slate-700/60">
                            Học viên
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 5. TABLE FOOTER WITH PAGINATION CONTROLS */}
        <div className="p-3.5 bg-slate-950/90 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-slate-400 text-[11px] flex flex-wrap items-center gap-2">
            <span>
              Đang xem trang <strong>{currentPage}</strong> ({filteredStudents.length} học sinh)
            </span>
            {totalStudentsCount > 0 && (
              <>
                <span>•</span>
                <span className="text-cyan-300 font-semibold">
                  Tổng hệ thống: <strong>{totalStudentsCount}</strong> học sinh
                </span>
              </>
            )}
            <span>•</span>
            <span className="text-emerald-400/90">
              ⚡ Tiết kiệm: Chỉ đọc {PAGE_SIZE} docs/trang
            </span>
          </div>

          {/* Hai nút "Trang trước" và "Trang sau" */}
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrevPage}
              disabled={currentPage <= 1 || loading}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition cursor-pointer shadow-sm"
              title="Về trang trước"
            >
              <ChevronLeft className="w-4 h-4 text-cyan-400" />
              <span>Trang trước</span>
            </button>

            <span className="rounded-xl bg-slate-900 border border-slate-700/80 px-3 py-1 text-xs font-mono font-bold text-white shadow-inner">
              Trang {currentPage}
            </span>

            <button
              onClick={handleNextPage}
              disabled={!hasMore || loading}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition cursor-pointer shadow-sm"
              title="Sang trang sau"
            >
              <span>Trang sau</span>
              <ChevronRight className="w-4 h-4 text-cyan-400" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
