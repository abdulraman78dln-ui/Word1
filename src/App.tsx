import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  clearAllLocalData,
  clearRecoveryDraft,
  createBlankDocument,
  deleteDocumentPermanently,
  emptyTrashDocuments,
  getAllDocuments,
  getAllRecoveryDrafts,
  loadAppSettings,
  loadUserProfile,
  saveAppSettings,
  saveDocument,
  saveUserProfile,
  seedInitialDocumentsOnce,
} from './services/storageService';
import { importDocumentFile } from './services/fileService';
import {
  DEFAULT_PAGE_SETTINGS,
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  type AppSettings,
  type RecoveryDraft,
  type UserProfile,
  type WordDocument,
} from './types/document';
import type { DocumentTemplate } from './data/templates';
import { Dashboard, type DashboardSection } from './components/Dashboard';
import { WordEditor } from './editor/WordEditor';
import { SettingsModal } from './components/SettingsModal';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [documents, setDocuments] = useState<WordDocument[]>([]);
  const [recoveryDrafts, setRecoveryDrafts] = useState<RecoveryDraft[]>([]);
  const [activeDoc, setActiveDoc] = useState<WordDocument | null>(null);
  const [dashboardSection, setDashboardSection] = useState<DashboardSection>('recent');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{ error?: string; warnings?: string[] } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const boot = async () => {
      try {
        const [loadedSettings, loadedProfile, seededDocs, drafts] = await Promise.all([
          loadAppSettings(),
          loadUserProfile(),
          seedInitialDocumentsOnce(),
          getAllRecoveryDrafts(),
        ]);
        setSettings(loadedSettings);
        setProfile(loadedProfile);
        setDocuments(seededDocs);
        setRecoveryDrafts(drafts);
      } finally {
        setLoading(false);
      }
    };
    void boot();
  }, []);

  // Sync theme, accent, and UI font scale to root element
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.theme === 'dark');
    root.setAttribute('data-accent', settings.accent);
    root.style.fontSize =
      settings.uiFontSize === 'compact'
        ? '14px'
        : settings.uiFontSize === 'comfortable'
          ? '17px'
          : '16px';
  }, [settings]);

  const refreshDocuments = useCallback(async () => {
    const all = await getAllDocuments();
    setDocuments(all);
  }, []);

  const handleUpdateSettings = async (next: AppSettings) => {
    setSettings(next);
    await saveAppSettings(next);
  };

  const handleUpdateProfile = async (next: UserProfile) => {
    setProfile(next);
    await saveUserProfile(next);
  };

  const handleSaveDocument = useCallback(async (doc: WordDocument): Promise<WordDocument> => {
    const saved = await saveDocument(doc);
    setDocuments((prev) => {
      const idx = prev.findIndex((d) => d.id === saved.id);
      if (idx === -1) return [saved, ...prev];
      const next = [...prev];
      next[idx] = saved;
      return next.sort((a, b) => b.updatedAt - a.updatedAt);
    });
    return saved;
  }, []);

  const handleCreateBlank = async () => {
    const blank = createBlankDocument('Untitled Document', '<p></p>', {
      pageSettings: {
        ...DEFAULT_PAGE_SETTINGS,
        pageSize: settings.defaultPageSize,
      },
    });
    const saved = await handleSaveDocument(blank);
    setActiveDoc(saved);
  };

  const handleCreateFromTemplate = async (tpl: DocumentTemplate) => {
    const created = createBlankDocument(tpl.name, tpl.content, {
      pageSettings: {
        ...DEFAULT_PAGE_SETTINGS,
        pageSize: settings.defaultPageSize,
        ...(tpl.pageSettings ?? {}),
      },
    });
    const saved = await handleSaveDocument(created);
    setActiveDoc(saved);
  };

  const handleOpenFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const imported = await importDocumentFile(file);
      const newDoc = createBlankDocument(imported.title, imported.content, {
        fileType: imported.fileType,
        pageSettings: {
          ...DEFAULT_PAGE_SETTINGS,
          pageSize: settings.defaultPageSize,
        },
      });
      const saved = await handleSaveDocument(newDoc);
      setActiveDoc(saved);
      if (imported.warnings.length > 0) {
        setImportFeedback({ warnings: imported.warnings });
      }
    } catch (err: unknown) {
      setImportFeedback({
        error: err instanceof Error ? err.message : 'Unable to open document.',
      });
    }
  };

  const handleRename = async (id: string, title: string) => {
    const target = documents.find((d) => d.id === id);
    if (!target) return;
    await handleSaveDocument({ ...target, title });
  };

  const handleDuplicate = async (doc: WordDocument) => {
    const copy = createBlankDocument(`${doc.title} (Copy)`, doc.content, {
      fileType: doc.fileType,
      pageSettings: { ...doc.pageSettings },
      references: { ...doc.references },
    });
    await handleSaveDocument(copy);
  };

  const handleToggleStar = async (doc: WordDocument) => {
    await handleSaveDocument({ ...doc, starred: !doc.starred });
  };

  const handleToggleShare = async (doc: WordDocument) => {
    await handleSaveDocument({ ...doc, shared: !doc.shared });
  };

  const handleMoveToTrash = async (doc: WordDocument) => {
    await handleSaveDocument({ ...doc, trashed: true });
  };

  const handleRestoreFromTrash = async (doc: WordDocument) => {
    await handleSaveDocument({ ...doc, trashed: false });
  };

  const handleDeletePermanently = async (id: string) => {
    await deleteDocumentPermanently(id);
    await refreshDocuments();
  };

  const handleEmptyTrash = async () => {
    await emptyTrashDocuments();
    await refreshDocuments();
  };

  const handleRecoverDraft = async (draft: RecoveryDraft) => {
    const existing = documents.find((d) => d.id === draft.docId);
    const recovered: WordDocument = existing
      ? {
          ...existing,
          title: draft.title,
          content: draft.content,
          pageSettings: draft.pageSettings,
          trashed: false,
        }
      : createBlankDocument(draft.title, draft.content, {
          id: draft.docId,
          pageSettings: draft.pageSettings,
        });
    const saved = await handleSaveDocument(recovered);
    await clearRecoveryDraft(draft.docId);
    setRecoveryDrafts((prev) => prev.filter((d) => d.docId !== draft.docId));
    setActiveDoc(saved);
  };

  const handleDiscardDraft = async (docId: string) => {
    await clearRecoveryDraft(docId);
    setRecoveryDrafts((prev) => prev.filter((d) => d.docId !== docId));
  };

  const handleClearAllData = async () => {
    await clearAllLocalData();
    setDocuments([]);
    setRecoveryDrafts([]);
    setActiveDoc(null);
    setSettings(DEFAULT_SETTINGS);
    setProfile(DEFAULT_PROFILE);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 text-sm font-medium">
        Loading Idrishis Word…
      </div>
    );
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".docx,.txt,.html,.htm,.odt,.iwdoc,.json"
        className="hidden"
        onChange={handleOpenFileChange}
      />

      {activeDoc ? (
        <WordEditor
          document={activeDoc}
          settings={settings}
          profile={profile}
          onUpdateSettings={(next) => void handleUpdateSettings(next)}
          onSaveDocument={handleSaveDocument}
          onBackToDashboard={async () => {
            await refreshDocuments();
            setActiveDoc(null);
          }}
          onCreateBlank={() => void handleCreateBlank()}
          onOpenFilePicker={() => fileInputRef.current?.click()}
          onOpenTemplates={() => {
            setDashboardSection('templates');
            setActiveDoc(null);
          }}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      ) : (
        <Dashboard
          documents={documents}
          recoveryDrafts={recoveryDrafts}
          settings={settings}
          profile={profile}
          initialSection={dashboardSection}
          onUpdateSettings={(next) => void handleUpdateSettings(next)}
          onOpenDocument={(doc) => setActiveDoc(doc)}
          onCreateBlank={() => void handleCreateBlank()}
          onCreateFromTemplate={(tpl) => void handleCreateFromTemplate(tpl)}
          onOpenFilePicker={() => fileInputRef.current?.click()}
          onRenameDocument={(id, title) => void handleRename(id, title)}
          onDuplicateDocument={(doc) => void handleDuplicate(doc)}
          onToggleStar={(doc) => void handleToggleStar(doc)}
          onToggleShare={(doc) => void handleToggleShare(doc)}
          onMoveToTrash={(doc) => void handleMoveToTrash(doc)}
          onRestoreFromTrash={(doc) => void handleRestoreFromTrash(doc)}
          onDeletePermanently={(id) => void handleDeletePermanently(id)}
          onEmptyTrash={() => void handleEmptyTrash()}
          onRecoverDraft={(draft) => void handleRecoverDraft(draft)}
          onDiscardDraft={(id) => void handleDiscardDraft(id)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={(next) => void handleUpdateSettings(next)}
        profile={profile}
        onUpdateProfile={(next) => void handleUpdateProfile(next)}
        documents={documents}
        onClearAllData={handleClearAllData}
      />

      {/* File Import Error / Compatibility Warnings Modal */}
      {importFeedback && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 iw-no-print">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl space-y-3">
            <h3 className={`text-sm font-bold ${importFeedback.error ? 'text-rose-600' : 'text-amber-600'}`}>
              {importFeedback.error ? 'Document Import Error' : 'Document Import Notes'}
            </h3>
            {importFeedback.error && (
              <p className="text-xs text-slate-700 dark:text-slate-300">{importFeedback.error}</p>
            )}
            {importFeedback.warnings && importFeedback.warnings.length > 0 && (
              <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                {importFeedback.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setImportFeedback(null)}
                className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
