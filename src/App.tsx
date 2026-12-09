import { useState } from 'react';
import { AlertCircle, KeyRound } from 'lucide-react';
import { HistoryTab } from './components/history/HistoryTab';
import { AppShell, type ActiveTab } from './components/layout/AppShell';
import { SessionReportView } from './components/report/SessionReportView';
import { ReviewNotebookTab } from './components/review/ReviewNotebookTab';
import { AudioVisualizer } from './components/session/AudioVisualizer';
import { LiveControls } from './components/session/LiveControls';
import { LiveTranscriptDrawer } from './components/session/LiveTranscriptDrawer';
import { PreSessionSetup } from './components/session/PreSessionSetup';
import { QuickSupportBar } from './components/session/QuickSupportBar';
import { SettingsModal } from './components/settings/SettingsModal';
import { useLiveSession } from './hooks/useLiveSession';
import { useProgressData } from './hooks/useProgressData';
import {
  getUserSettings,
  saveUserPreferences,
  setStoredApiKey,
} from './storage/settingsStorage';
import type { SessionConfig } from './types/session';

export function App() {
  const [initialSettings] = useState(() => getUserSettings());
  const [apiKey, setApiKey] = useState(initialSettings.apiKey);
  const [sessionConfig, setSessionConfig] = useState<SessionConfig>(
    initialSettings.defaultConfig
  );
  const [showTranscriptByDefault, setShowTranscriptByDefault] = useState(
    initialSettings.showTranscriptByDefault
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('live');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const progress = useProgressData();

  const live = useLiveSession({
    initialTranscriptVisible: showTranscriptByDefault,
    onSessionPersisted: progress.saveCompletedSession,
  });

  const handleSaveApiKey = (nextKey: string) => {
    setStoredApiKey(nextKey);
    setApiKey(nextKey);
  };

  const handleConfigChange = (nextConfig: SessionConfig) => {
    setSessionConfig(nextConfig);
    saveUserPreferences({ defaultConfig: nextConfig });
  };

  const handleToggleTranscriptDefault = (show: boolean) => {
    setShowTranscriptByDefault(show);
    saveUserPreferences({ showTranscriptByDefault: show });
  };

  const hasApiKey = apiKey.trim().length > 0;
  const isConfigLocked =
    live.phase === 'connecting' ||
    live.phase === 'active' ||
    live.phase === 'ending' ||
    live.phase === 'generating_report';

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      hasApiKey={hasApiKey}
      pendingReviewCount={progress.stats.pendingReviewCount}
      onOpenSettings={() => setSettingsOpen(true)}
    >
      {activeTab === 'live' && (
        <div className="space-y-5">
          {!hasApiKey && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4">
              <div className="flex items-start gap-3">
                <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                <div>
                  <p className="text-sm font-semibold text-amber-100">
                    Configure sua GEMINI_API_KEY para começar
                  </p>
                  <p className="text-xs text-amber-200/80">
                    Sua chave fica salva apenas no navegador (<code className="text-amber-100">localStorage</code>) e conecta você diretamente ao tutor de áudio.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
              >
                Abrir Configurações
              </button>
            </div>
          )}

          {live.errorMessage && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{live.errorMessage}</span>
            </div>
          )}

          {live.phase === 'completed' && live.completedSession ? (
            <SessionReportView
              session={live.completedSession}
              onStartNewSession={live.resetToIdle}
            />
          ) : (
            <>
              <PreSessionSetup
                config={sessionConfig}
                disabled={isConfigLocked}
                onChange={handleConfigChange}
              />

              <AudioVisualizer
                phase={live.phase}
                isMuted={live.isMuted}
                isTutorSpeaking={live.isTutorSpeaking}
                getAnalysers={live.getAnalysers}
              />

              <LiveControls
                phase={live.phase}
                isMuted={live.isMuted}
                isTranscriptVisible={live.isTranscriptVisible}
                elapsedSeconds={live.elapsedSeconds}
                hasApiKey={hasApiKey}
                onStart={() => void live.startSession(apiKey, sessionConfig)}
                onEnd={() => void live.endSession(apiKey)}
                onToggleMute={live.toggleMute}
                onToggleTranscript={live.toggleTranscriptVisible}
              />

              <QuickSupportBar
                disabled={live.phase !== 'active'}
                isLoading={live.isQuickHelperLoading}
                helperResult={live.quickHelper}
                onSaySlower={live.triggerSayThatSlower}
                onHowCanIReply={() =>
                  void live.triggerHowCanIReply(apiKey, sessionConfig)
                }
                onTranslateLast={() =>
                  void live.triggerTranslateLastMessage(apiKey)
                }
                onDismissHelper={live.dismissQuickHelper}
              />

              <LiveTranscriptDrawer
                entries={live.transcript}
                isVisible={live.isTranscriptVisible}
              />
            </>
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <HistoryTab
          sessions={progress.sessions}
          stats={progress.stats}
          onDeleteSession={progress.removeSession}
        />
      )}

      {activeTab === 'review' && (
        <ReviewNotebookTab
          items={progress.reviewItems}
          onToggleMastered={progress.toggleReviewMastered}
        />
      )}

      <SettingsModal
        isOpen={settingsOpen}
        apiKey={apiKey}
        showTranscriptByDefault={showTranscriptByDefault}
        onClose={() => setSettingsOpen(false)}
        onSaveApiKey={handleSaveApiKey}
        onToggleTranscriptDefault={handleToggleTranscriptDefault}
        onExportBackup={progress.exportBackup}
        onImportBackup={progress.importBackup}
        onClearAllData={progress.clearAll}
      />
    </AppShell>
  );
}

export default App;
