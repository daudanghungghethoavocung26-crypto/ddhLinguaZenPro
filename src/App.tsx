import React from 'react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { Header } from './components/layout/Header.tsx';
import { SRSReviewView } from './components/srs/SRSReviewView.tsx';
import { VocabularyVaultView } from './components/vault/VocabularyVaultView.tsx';
import { ScenarioPlayer } from './components/scenarios/ScenarioPlayer.tsx';
import { SocraticTutorView } from './components/tutor/SocraticTutorView.tsx';
import { MockTestView } from './components/tests/MockTestView.tsx';
import { ProgressHabitsView } from './components/progress/ProgressHabitsView.tsx';
import { AdminDashboardView } from './components/admin/AdminDashboardView.tsx';
import { ZenFocusOverlay } from './components/zen/ZenFocusOverlay.tsx';
import { OfflineIndicator } from './components/pwa/OfflineIndicator.tsx';

import { LeaderboardView } from './components/leaderboard/LeaderboardView.tsx';
import { StudySquadView } from './components/community/StudySquadView.tsx';

const AppContent: React.FC = () => {
  const { activeTab } = useApp();

  return (
    <div className="min-h-screen bg-[#0B1020] text-[#F7F8FF] flex flex-col justify-between selection:bg-[#8057F5]/30 selection:text-[#38D9F2] relative overflow-x-hidden">
      {/* Ambient background soft glow */}
      <div className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[380px] bg-gradient-to-b from-[#8057F5]/12 via-[#38D9F2]/6 to-transparent blur-3xl -z-10" />

      <div>
        <Header />

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          {activeTab === 'srs' && <SRSReviewView />}
          {activeTab === 'vault' && <VocabularyVaultView />}
          {activeTab === 'scenarios' && <ScenarioPlayer />}
          {activeTab === 'tutor' && <SocraticTutorView />}
          {activeTab === 'tests' && <MockTestView />}
          {activeTab === 'progress' && <ProgressHabitsView />}
          {activeTab === 'leaderboard' && <LeaderboardView />}
          {activeTab === 'community' && <StudySquadView />}
          {activeTab === 'admin' && <AdminDashboardView />}
        </main>
      </div>

      {/* Minimal Polished Footer */}
      <footer className="w-full border-t border-[#1E2C52] py-4 text-center text-xs text-[#AAB6CC] bg-[#0B1020]/95 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-[#21C995]">Mr. Đậu Language</span>
            <span className="text-[#1E2C52]">•</span>
            <span className="text-[#AAB6CC]">Foundation v1.2.0 • Spaced Repetition (SM-2) & Socratic AI Tutor</span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-[#7483A3]">
            <span>Offline PWA Ready</span>
            <span>•</span>
            <span>Admin Center</span>
            <span>•</span>
            <span>Zero-Cost Infrastructure</span>
          </div>
        </div>
      </footer>

      {/* Distraction-Free Zen Focus Overlay */}
      <ZenFocusOverlay />

      {/* Offline Toast Indicator */}
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
