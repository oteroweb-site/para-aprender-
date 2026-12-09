import { useRef, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  apiKey: string;
  showTranscriptByDefault: boolean;
  onClose: () => void;
  onSaveApiKey: (key: string) => void;
  onToggleTranscriptDefault: (show: boolean) => void;
  onExportBackup: () => Promise<void>;
  onImportBackup: (
    rawJson: string,
    mode: 'merge' | 'replace'
  ) => Promise<{ importedSessions: number; importedReviewItems: number }>;
  onClearAllData: () => Promise<void>;
}

export function SettingsModal({
  isOpen,
  apiKey,
  showTranscriptByDefault,
  onClose,
  onSaveApiKey,
  onToggleTranscriptDefault,
  onExportBackup,
  onImportBackup,
  onClearAllData,
}: SettingsModalProps) {
  const [draftKey, setDraftKey] = useState(apiKey);
  const [revealKey, setRevealKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveApiKey(draftKey.trim());
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleExport = async () => {
    try {
      setErrorMessage(null);
      await onExportBackup();
      setStatusMessage('Backup JSON exportado com sucesso.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Erro ao exportar backup.'
      );
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setErrorMessage(null);
      const text = await file.text();
      const res = await onImportBackup(text, 'merge');
      setStatusMessage(
        `Backup restaurado: ${res.importedSessions} aula(s) e ${res.importedReviewItems} item(ns) de revisão.`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Falha ao importar arquivo JSON.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleClear = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    await onClearAllData();
    setConfirmClear(false);
    setStatusMessage('Todos os dados locais de histórico e revisão foram apagados.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-100">
            Configurações e Backup
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
            aria-label="Fechar configurações"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[80vh] space-y-6 overflow-y-auto p-6">
          {/* API Key Section */}
          <form onSubmit={handleSaveKey} className="space-y-3">
            <label
              htmlFor="gemini-api-key"
              className="flex items-center gap-2 text-sm font-medium text-slate-200"
            >
              <KeyRound className="h-4 w-4 text-indigo-400" />
              GEMINI_API_KEY
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  id="gemini-api-key"
                  type={revealKey ? 'text' : 'password'}
                  value={draftKey}
                  onChange={(e) => setDraftKey(e.target.value)}
                  placeholder="AIza..."
                  autoComplete="off"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 pr-10 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setRevealKey((v) => !v)}
                  className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-slate-200"
                  aria-label={revealKey ? 'Ocultar chave' : 'Mostrar chave'}
                >
                  {revealKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500"
              >
                {savedNotice ? (
                  <>
                    <Check className="h-4 w-4" /> Salvo
                  </>
                ) : (
                  'Salvar'
                )}
              </button>
            </div>
            <p className="flex items-start gap-2 text-xs text-slate-400">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                Sua chave é salva apenas localmente no <code className="text-slate-300">localStorage</code> do seu navegador e nunca é incluída em arquivos de backup.
              </span>
            </p>
          </form>

          {/* Preferences */}
          <div className="border-t border-slate-800 pt-5">
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-200">
                  Exibir transcrição por padrão
                </p>
                <p className="text-xs text-slate-400">
                  Desativado por padrão para treinar primeiro a compreensão auditiva.
                </p>
              </div>
              <input
                type="checkbox"
                checked={showTranscriptByDefault}
                onChange={(e) => onToggleTranscriptDefault(e.target.checked)}
                className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-indigo-500 focus:ring-indigo-500"
              />
            </label>
          </div>

          {/* IndexedDB Backup Section */}
          <div className="space-y-3 border-t border-slate-800 pt-5">
            <h3 className="text-sm font-medium text-slate-200">
              Backup Local (IndexedDB)
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
              >
                <Download className="h-4 w-4 text-indigo-400" />
                Exportar JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
              >
                <Upload className="h-4 w-4 text-emerald-400" />
                Importar JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleClear}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-medium transition ${
                  confirmClear
                    ? 'border-rose-500/60 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                    : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-rose-500/40 hover:text-rose-300'
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {confirmClear
                  ? 'Clique novamente para confirmar a exclusão do histórico'
                  : 'Limpar histórico e caderno de revisão'}
              </button>
            </div>
          </div>

          {statusMessage && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
              {statusMessage}
            </div>
          )}

          {errorMessage && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
              {errorMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
