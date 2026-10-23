import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  Users,
  Trophy,
  Flame,
  Clock,
  Sparkles,
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  Heart,
  Coffee,
  Zap,
  Gift,
  Share2,
  Check,
  Bell,
  Headphones,
  Maximize2,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { StudySquad, StudyRoomPeer } from '../../types/index.ts';
import { ambientAudioEngine, AmbientSoundType } from '../../utils/ambientAudio.ts';

export const StudySquadView: React.FC = () => {
  const { userProfile, updateUserProfile } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'squad' | 'study_room'>('squad');

  // Squad State
  const [squad, setSquad] = useState<StudySquad>({
    id: 'squad_bk_hust_01',
    name: 'Biệt Đội Săn IELTS 7.5+ Bách Khoa',
    inviteCode: 'HUST75',
    targetWeeklyXp: 1800,
    currentWeeklyXp: 1420,
    chestStatus: 'locked',
    chestRewards: {
      gems: 120,
      badgeName: '🛡️ Tri Kỷ Cùng Tiến (Squad Legend)',
      voucherCode: 'SQUAD-BK2026-30OFF',
      pdfMaterialTitle: 'Ebook Độc Quyền: 120 Collocations C1 Thường Gặp Trong Writing & Speaking',
    },
    members: [
      {
        id: 'u1',
        name: 'Hoàng Nam (Đội trưởng)',
        avatar: '👨‍🎓',
        weeklyXp: 520,
        targetXp: 360,
        streak: 19,
        statusText: 'Đã hoàn thành mục tiêu tuần! Đang cày thêm',
      },
      {
        id: 'u2',
        name: userProfile.name || 'Bạn (Học bá)',
        avatar: '🚀',
        weeklyXp: 450,
        targetXp: 360,
        streak: userProfile.streak || 14,
        isUser: true,
        statusText: 'Vừa học xong 15 thẻ từ vựng SM-2',
      },
      {
        id: 'u3',
        name: 'Phương Linh',
        avatar: '👩‍💻',
        weeklyXp: 310,
        targetXp: 360,
        streak: 8,
        statusText: 'Đang làm bài Mock Test Listening',
      },
      {
        id: 'u4',
        name: 'Minh Trí',
        avatar: '⚡',
        weeklyXp: 140,
        targetXp: 360,
        streak: 4,
        statusText: 'Hôm nay bận thi đồ án, tối sẽ cày bù!',
      },
      {
        id: 'u5',
        name: 'Gia Huy',
        avatar: '😴',
        weeklyXp: 0,
        targetXp: 360,
        streak: 0,
        statusText: 'Chưa có hoạt động nào trong tuần này...',
      },
    ],
  });

  const [copiedCode, setCopiedCode] = useState(false);
  const [chestClaimed, setChestClaimed] = useState(false);
  const [nudgeMessage, setNudgeMessage] = useState<string | null>(null);

  // Virtual Study Room State (Lofi Pomodoro & Silent Study With Me)
  const [pomoMinutes, setPomoMinutes] = useState(25);
  const [pomoSeconds, setPomoSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [pomoMode, setPomoMode] = useState<'focus' | 'break'>('focus');
  const [lofiAudioMode, setLofiAudioMode] = useState<'rain' | 'cafe' | 'off'>('off');
  const [myTask, setMyTask] = useState('Ôn 20 từ vựng C1 Oxford');

  // Study Peers
  const [peers, setPeers] = useState<StudyRoomPeer[]>([
    {
      id: 'p1',
      name: 'Thu Trang (ĐH Ngoại Thương)',
      avatar: '👩‍🎓',
      avatarType: 'lofi_girl',
      task: 'Giải đề Cam 18 Test 3 Reading',
      focusMinutes: 45,
      isMuted: true,
      isCamOn: false,
      kudosReceived: 18,
    },
    {
      id: 'p2',
      name: 'Đức Anh (ĐH Bách Khoa)',
      avatar: '👨‍💻',
      avatarType: 'lofi_boy',
      task: 'Học Anki 50 Kanji N2',
      focusMinutes: 120,
      isMuted: true,
      isCamOn: false,
      kudosReceived: 24,
    },
    {
      id: 'p3',
      name: 'Mai Hoa (ĐH Y Hà Nội)',
      avatar: '🩺',
      avatarType: 'cat_zen',
      task: 'Dịch thuật bài báo y khoa Lancet',
      focusMinutes: 90,
      isMuted: true,
      isCamOn: false,
      kudosReceived: 31,
    },
  ]);

  // Pomodoro countdown timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerRunning) {
      interval = setInterval(() => {
        if (pomoSeconds > 0) {
          setPomoSeconds((prev) => prev - 1);
        } else if (pomoMinutes > 0) {
          setPomoMinutes((prev) => prev - 1);
          setPomoSeconds(59);
        } else {
          // Timer finished
          if (pomoMode === 'focus') {
            confetti({ particleCount: 60, spread: 60 });
            setPomoMode('break');
            setPomoMinutes(5);
            setPomoSeconds(0);
          } else {
            setPomoMode('focus');
            setPomoMinutes(25);
            setPomoSeconds(0);
          }
          setIsTimerRunning(false);
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, pomoMinutes, pomoSeconds, pomoMode]);

  // Dọn dẹp Web Audio Synthesizer khi người dùng rời khỏi màn hình
  useEffect(() => {
    return () => {
      ambientAudioEngine.stop();
    };
  }, []);

  const handleSelectAudioMode = (mode: AmbientSoundType) => {
    setLofiAudioMode(mode);
    ambientAudioEngine.setSoundMode(mode);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(squad.inviteCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleNudgeMember = (member: { id: string; name: string }) => {
    setNudgeMessage(`Đã gửi thông báo nhắc học đến "${member.name}"! Bro ơi vào gánh team! 🔥`);
    setTimeout(() => setNudgeMessage(null), 4000);
  };

  const handleClaimChest = () => {
    confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
    setChestClaimed(true);
    updateUserProfile({
      gemBalance: (userProfile.gemBalance || 0) + squad.chestRewards.gems,
    });
  };

  const handleSendKudos = (peerId: string) => {
    setPeers((prev) =>
      prev.map((p) => (p.id === peerId ? { ...p, kudosReceived: p.kudosReceived + 1 } : p))
    );
  };

  const progressPercent = Math.min(100, Math.round((squad.currentWeeklyXp / squad.targetWeeklyXp) * 100));

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fadeIn pb-12">
      {/* Top Navigation Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1E2C52] pb-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#F7F8FF] flex items-center gap-2">
            <Users className="w-6 h-6 text-[#8057F5]" />
            <span>Cộng Đồng & Tự Học Cùng Tiến</span>
          </h1>
          <p className="text-xs text-[#AAB6CC] mt-0.5">
            Mô hình Study Squad & Phòng học ảo Silent Study With Me cho sinh viên
          </p>
        </div>

        <div className="flex rounded-xl bg-[#121B33] p-1 border border-[#1E2C52] shadow-inner">
          <button
            onClick={() => setActiveSubTab('squad')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              activeSubTab === 'squad'
                ? 'bg-[#8057F5] text-[#F7F8FF] shadow-md'
                : 'text-[#AAB6CC] hover:text-[#F7F8FF]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Đội Học Tập (Squad)</span>
          </button>
          <button
            onClick={() => setActiveSubTab('study_room')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              activeSubTab === 'study_room'
                ? 'bg-[#21C995] text-[#0B1020] shadow-md font-extrabold'
                : 'text-[#AAB6CC] hover:text-[#F7F8FF]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Phòng Học Ảo (Pomodoro)</span>
          </button>
        </div>
      </div>

      {/* SUBTAB 1: STUDY SQUAD CHALLENGE */}
      {activeSubTab === 'squad' && (
        <div className="space-y-6">
          {/* Squad Header Card */}
          <div className="relative overflow-hidden rounded-3xl border border-[#8057F5]/30 bg-gradient-to-r from-[#121B33] via-[#1a1e3d] to-[#121B33] p-6 shadow-2xl">
            <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-[#8057F5]/10 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-[#38D9F2]/10 blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="rounded-full bg-[#8057F5]/20 px-3 py-0.5 text-[11px] font-bold text-[#8057F5] border border-[#8057F5]/30">
                  THỬ THÁCH ĐỒNG HÀNH TUẦN
                </span>
                <h2 className="text-lg font-black text-[#F7F8FF] mt-1.5 flex items-center gap-2">
                  <span>{squad.name}</span>
                </h2>
                <p className="text-xs text-[#AAB6CC] mt-1">
                  Mục tiêu tuần: <strong className="text-[#F7F8FF]">{squad.targetWeeklyXp} XP</strong> cả đội. Hoàn thành để mở khóa <strong className="text-[#FFC857]">Rương Bách Khoa</strong>!
                </p>
              </div>

              {/* Invite Code Pill */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyCode}
                  className="flex items-center gap-1.5 rounded-2xl border border-[#8057F5]/40 bg-[#8057F5]/15 px-3.5 py-2 text-xs font-bold text-[#8057F5] hover:bg-[#8057F5]/25 transition cursor-pointer shadow-md"
                  title="Sao chép mã mời đội"
                >
                  {copiedCode ? <Check className="w-4 h-4 text-[#21C995]" /> : <Share2 className="w-4 h-4" />}
                  <span>Mã Đội: <strong className="text-[#F7F8FF]">{squad.inviteCode}</strong></span>
                </button>
              </div>
            </div>

            {/* Shared Progress Bar */}
            <div className="mt-5 space-y-2 relative z-10">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#AAB6CC] flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-[#FFC857]" />
                  Tiến độ chung: <strong className="text-[#F7F8FF] font-mono">{squad.currentWeeklyXp}</strong> / {squad.targetWeeklyXp} XP
                </span>
                <span className="text-[#38D9F2] font-mono">{progressPercent}%</span>
              </div>
              <div className="h-3 w-full rounded-full bg-[#0B1020] p-0.5 border border-[#1E2C52]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#8057F5] via-[#38D9F2] to-[#21C995] transition-all duration-700"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Peer Pressure Alert */}
            <div className="mt-4 rounded-xl border border-[#FFC857]/30 bg-[#FFC857]/10 p-3 flex items-start gap-2.5 text-xs text-[#FFC857]">
              <ShieldAlert className="w-4 h-4 text-[#FFC857] shrink-0 mt-0.5" />
              <div>
                <strong>Quy tắc Áp Lực Tích Cực:</strong> Nếu 1 thành viên đạt dưới <strong>100 XP</strong> trong tuần, Rương Kho Báu sẽ bị giảm 50% phần thưởng. Hãy cùng kéo nhau về đích!
              </div>
            </div>
          </div>

          {/* Toast Nudge Message */}
          {nudgeMessage && (
            <div className="rounded-xl border border-[#8057F5]/40 bg-[#121B33] p-3 text-xs text-[#F7F8FF] animate-fadeIn flex items-center gap-2 shadow-lg">
              <Bell className="w-4 h-4 text-[#FFC857] animate-bounce" />
              <span>{nudgeMessage}</span>
            </div>
          )}

          {/* Members Contribution List */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#AAB6CC] uppercase tracking-wider flex items-center gap-2">
              <Users className="w-4 h-4 text-[#8057F5]" />
              <span>Bảng Đóng Góp Thành Viên ({squad.members.length}/5)</span>
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              {squad.members.map((member) => {
                const isUnderPerforming = member.weeklyXp < 100;
                return (
                  <div
                    key={member.id}
                    className={`rounded-2xl border p-4 transition shadow-md ${
                      member.isUser
                        ? 'border-[#8057F5]/40 bg-[#8057F5]/10'
                        : isUnderPerforming
                        ? 'border-[#FF7A90]/30 bg-[#FF7A90]/10'
                        : 'border-[#1E2C52] bg-[#121B33]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{member.avatar}</span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-[#F7F8FF]">{member.name}</span>
                            {member.isUser && (
                              <span className="rounded bg-[#8057F5]/25 px-1.5 py-0.2 text-[9px] font-bold text-[#8057F5]">
                                BẠN
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[#AAB6CC] flex items-center gap-1 mt-0.5">
                            <Flame className="w-3 h-3 text-[#FFC857]" /> Chuỗi: {member.streak} ngày
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="font-mono text-sm font-extrabold text-[#21C995] block">
                          {member.weeklyXp} XP
                        </span>
                        <span className="text-[10px] text-[#7483A3]">
                          Mục tiêu: {member.targetXp} XP
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#AAB6CC] mt-2 italic">
                      "{member.statusText}"
                    </p>

                    {/* Nudge Action Button */}
                    {!member.isUser && isUnderPerforming && (
                      <div className="mt-3 pt-2.5 border-t border-[#1E2C52] flex items-center justify-between">
                        <span className="text-[10px] font-bold text-[#FF7A90]">⚠️ Báo động lười biếng</span>
                        <button
                          onClick={() => handleNudgeMember(member)}
                          className="rounded-lg bg-[#FF7A90]/20 border border-[#FF7A90]/40 px-2.5 py-1 text-[11px] font-bold text-[#FF7A90] hover:bg-[#FF7A90]/30 transition cursor-pointer flex items-center gap-1"
                        >
                          <Bell className="w-3 h-3" />
                          <span>Gõ đầu nhắc học</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Treasure Chest Section */}
          <div className="rounded-3xl border border-[#FFC857]/30 bg-gradient-to-b from-[#121B33] to-[#0B1020] p-6 text-center space-y-4 shadow-xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#FFC857]/15 border border-[#FFC857]/40 text-3xl shadow-inner">
              🎁
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#F7F8FF]">Rương Kho Báu Đội Học Tập Tuần Này</h3>
              <p className="text-xs text-[#AAB6CC] mt-1 max-w-md mx-auto">
                Cả đội cùng đạt 1800 XP để nhận trọn bộ quà tặng độc quyền dành riêng cho sinh viên!
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl mx-auto text-left text-xs">
              <div className="rounded-xl bg-[#0B1020] p-3 border border-[#1E2C52]">
                <span className="text-[#7483A3] block text-[10px] uppercase font-bold">Thưởng Gems</span>
                <span className="text-[#38D9F2] font-bold font-mono text-sm">💎 +{squad.chestRewards.gems} Gems</span>
              </div>
              <div className="rounded-xl bg-[#0B1020] p-3 border border-[#1E2C52]">
                <span className="text-[#7483A3] block text-[10px] uppercase font-bold">Huy Hiệu Hiếm</span>
                <span className="text-[#FFC857] font-bold text-xs truncate block">{squad.chestRewards.badgeName}</span>
              </div>
              <div className="rounded-xl bg-[#0B1020] p-3 border border-[#1E2C52]">
                <span className="text-[#7483A3] block text-[10px] uppercase font-bold">Voucher Học Phí</span>
                <span className="text-[#21C995] font-mono font-bold text-xs">{squad.chestRewards.voucherCode}</span>
              </div>
            </div>

            <div className="pt-2">
              <button
                disabled={chestClaimed}
                onClick={handleClaimChest}
                className={`rounded-2xl px-6 py-2.5 text-xs font-bold transition shadow-lg cursor-pointer ${
                  chestClaimed
                    ? 'bg-[#172242] text-[#7483A3] border border-[#1E2C52] cursor-not-allowed'
                    : 'gradient-hero-btn text-[#0B1020]'
                }`}
              >
                {chestClaimed ? '✓ Đã Mở Khóa Rương Tuần Này' : 'Mở Khóa Rương Kho Báu (Demo)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: VIRTUAL STUDY ROOM (POMODORO & SILENT STUDY WITH ME) */}
      {activeSubTab === 'study_room' && (
        <div className="space-y-6">
          {/* Pomodoro Master Deck */}
          <div className="rounded-3xl border border-[#1E2C52] bg-[#121B33] p-6 text-center space-y-4 shadow-xl">
            <div className="flex items-center justify-center gap-2">
              <span
                className={`rounded-full px-3 py-0.5 text-xs font-bold border ${
                  pomoMode === 'focus'
                    ? 'bg-[#21C995]/15 text-[#21C995] border-[#21C995]/30'
                    : 'bg-[#38D9F2]/15 text-[#38D9F2] border-[#38D9F2]/30'
                }`}
              >
                {pomoMode === 'focus' ? '🎯 CHU KỲ TẬP TRUNG (25 PHÚT)' : '☕ GIẢI LAO NGẮN (5 PHÚT)'}
              </span>
            </div>

            {/* Giant Clock */}
            <div className="font-mono text-6xl font-black text-[#F7F8FF] tracking-widest my-2 drop-shadow-md">
              {String(pomoMinutes).padStart(2, '0')}:{String(pomoSeconds).padStart(2, '0')}
            </div>

            {/* Timer Controls */}
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setIsTimerRunning(!isTimerRunning)}
                className="flex items-center gap-2 rounded-2xl bg-[#21C995] hover:bg-[#21C995]/90 px-6 py-3 text-sm font-bold text-[#0B1020] transition cursor-pointer shadow-lg"
              >
                {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                <span>{isTimerRunning ? 'Tạm Dừng' : 'Bắt Đầu Học'}</span>
              </button>
              <button
                onClick={() => {
                  setIsTimerRunning(false);
                  setPomoMinutes(25);
                  setPomoSeconds(0);
                }}
                className="rounded-2xl border border-[#1E2C52] bg-[#172242] p-3 text-[#AAB6CC] hover:text-[#F7F8FF] transition cursor-pointer"
                title="Đặt lại đồng hồ"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {/* Lofi Ambience Sound Bar */}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="text-[#AAB6CC] flex items-center gap-1 font-medium">
                <Headphones className="w-3.5 h-3.5 text-[#8057F5]" />
                Âm thanh thư giãn (Web Audio 0KB):
              </span>
              <button
                onClick={() => handleSelectAudioMode('rain')}
                className={`rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                  lofiAudioMode === 'rain'
                    ? 'bg-[#38D9F2]/20 text-[#38D9F2] border border-[#38D9F2]/40 shadow-sm'
                    : 'bg-[#0B1020] text-[#AAB6CC] hover:text-[#F7F8FF] border border-[#1E2C52]'
                }`}
              >
                <span>🌧️ Tiếng mưa rơi</span>
                {lofiAudioMode === 'rain' && (
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#38D9F2] opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#38D9F2]"></span>
                  </span>
                )}
              </button>
              <button
                onClick={() => handleSelectAudioMode('cafe')}
                className={`rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                  lofiAudioMode === 'cafe'
                    ? 'bg-[#FFC857]/20 text-[#FFC857] border border-[#FFC857]/40 shadow-sm'
                    : 'bg-[#0B1020] text-[#AAB6CC] hover:text-[#F7F8FF] border border-[#1E2C52]'
                }`}
              >
                <span>☕ Quán cà phê (Pink Noise)</span>
                {lofiAudioMode === 'cafe' && (
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FFC857] opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FFC857]"></span>
                  </span>
                )}
              </button>
              <button
                onClick={() => handleSelectAudioMode('off')}
                className={`rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer ${
                  lofiAudioMode === 'off'
                    ? 'bg-[#172242] text-[#F7F8FF] border border-[#1E2C52]'
                    : 'bg-[#0B1020] text-[#7483A3] border border-[#1E2C52] hover:text-[#F7F8FF]'
                }`}
              >
                🔇 Tắt âm
              </button>
            </div>
          </div>

          {/* User's Current Task Status */}
          <div className="rounded-2xl bg-[#121B33] border border-[#1E2C52] p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shadow-md">
            <div className="w-full sm:w-auto flex items-center gap-2">
              <span className="text-[#AAB6CC] font-semibold whitespace-nowrap">Mục tiêu của bạn:</span>
              <input
                type="text"
                value={myTask}
                onChange={(e) => setMyTask(e.target.value)}
                className="w-full sm:w-80 rounded-xl bg-[#0B1020] border border-[#1E2C52] px-3 py-1.5 text-xs text-[#F7F8FF] focus:outline-none focus:border-[#21C995]"
                placeholder="Nhập nhiệm vụ phiên này..."
              />
            </div>
            <span className="text-[11px] text-[#21C995] font-medium">
              🔒 Mic luôn tắt để bảo đảm sự tĩnh lặng tuyệt đối cho cả phòng
            </span>
          </div>

          {/* Peers Live Workstation (Study With Me) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#AAB6CC] uppercase tracking-wider flex items-center gap-2">
                <Users className="w-4 h-4 text-[#21C995]" />
                <span>Bạn Cùng Bàn Đang Trực Tuyến ({peers.length + 1} người)</span>
              </h3>
              <span className="text-[11px] text-[#7483A3]">Thả tim cổ vũ không tiếng ồn (Silent Kudos)</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              {/* My Station */}
              <div className="rounded-2xl border border-[#21C995]/40 bg-[#121B33] p-4 space-y-3 relative overflow-hidden shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">💻</span>
                    <div>
                      <span className="text-xs font-bold text-[#F7F8FF] block">Bạn (Đang tập trung)</span>
                      <span className="text-[10px] text-[#21C995] font-mono">Đã học: 25 phút</span>
                    </div>
                  </div>
                  <span className="rounded bg-[#21C995]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#21C995]">
                    Live
                  </span>
                </div>
                <div className="h-28 rounded-xl bg-[#0B1020] border border-[#1E2C52] flex flex-col items-center justify-center text-center p-3">
                  <div className="h-10 w-10 rounded-full bg-[#21C995]/15 border border-[#21C995]/30 flex items-center justify-center text-xl mb-1">
                    ☕
                  </div>
                  <span className="text-[11px] text-[#AAB6CC] font-medium line-clamp-2">
                    "{myTask}"
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#7483A3] pt-1">
                  <span>🔇 Mic tắt</span>
                  <span>❤️ Nhận 12 tim</span>
                </div>
              </div>

              {/* Other Peers */}
              {peers.map((peer) => (
                <div
                  key={peer.id}
                  className="rounded-2xl border border-[#1E2C52] bg-[#121B33] p-4 space-y-3 relative hover:border-[#2A3B6B] transition shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{peer.avatar}</span>
                      <div>
                        <span className="text-xs font-bold text-[#F7F8FF] block">{peer.name}</span>
                        <span className="text-[10px] text-[#7483A3] font-mono">
                          Tập trung: {peer.focusMinutes}p
                        </span>
                      </div>
                    </div>
                    <span className="flex h-2 w-2 rounded-full bg-[#21C995] animate-pulse" />
                  </div>

                  {/* Silent Co-working Workspace Frame */}
                  <div className="h-28 rounded-xl bg-[#0B1020] border border-[#1E2C52] flex flex-col items-center justify-center text-center p-3 relative group">
                    <div className="h-10 w-10 rounded-full bg-[#172242] border border-[#1E2C52] flex items-center justify-center text-xl mb-1 group-hover:scale-110 transition">
                      {peer.avatarType === 'lofi_girl' ? '✍️' : peer.avatarType === 'lofi_boy' ? '📖' : '🐾'}
                    </div>
                    <span className="text-[11px] text-[#AAB6CC] font-medium line-clamp-2">
                      "{peer.task}"
                    </span>
                  </div>

                  {/* Silent Kudos Button */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-[#7483A3]">🔇 Muted</span>
                    <button
                      onClick={() => handleSendKudos(peer.id)}
                      className="flex items-center gap-1 rounded-xl bg-[#172242] hover:bg-[#1E2C52] px-2.5 py-1 text-[11px] font-bold text-[#FF7A90] transition cursor-pointer"
                      title="Gửi tim cổ vũ tinh thần"
                    >
                      <Heart className="w-3 h-3 text-[#FF7A90] fill-[#FF7A90]" />
                      <span>{peer.kudosReceived}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
