import React, { useMemo, useState } from 'react';
import {
  Clock,
  Copy,
  Download,
  Edit3,
  FilePlus2,
  FileText,
  FolderOpen,
  LayoutGrid,
  Moon,
  MoreVertical,
  RotateCcw,
  Search,
  Settings,
  Share2,
  Star,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { DOCUMENT_TEMPLATES, type DocumentTemplate } from '../data/templates';
import { exportDocumentByFormat } from '../services/fileService';
import type {
  AppSettings,
  RecoveryDraft,
  UserProfile,
  WordDocument,
} from '../types/document';
import { BrandLogo, OfflineIndicator, PWAInstallButton } from './BrandLogo';

export type DashboardSection = 'recent' | 'my' | 'starred' | 'shared' | 'templates' | 'trash';

interface DashboardProps {
  documents: WordDocument[];
  recoveryDrafts: RecoveryDraft[];
  settings: AppSettings;
  profile: UserProfile;
  initialSection?: DashboardSection;
  onUpdateSettings: (next: AppSettings) => void;
  onOpenDocument: (doc: WordDocument) => void;
  onCreateBlank: () => void;
  onCreateFromTemplate: (template: DocumentTemplate) => void;
  onOpenFilePicker: () => void;
  onRenameDocument: (id: string, title: string) => void;
  onDuplicateDocument: (doc: WordDocument) => void;
  onToggleStar: (doc: WordDocument) => void;
  onToggleShare: (doc: WordDocument) => void;
  onMoveToTrash: (doc: WordDocument) => void;
  onRestoreFromTrash: (doc: WordDocument) => void;
  onDeletePermanently: (id: string) => void;
  onEmptyTrash: () => void;
  onRecoverDraft: (draft: RecoveryDraft) => void;
  onDiscardDraft: (docId: string) => void;
  onOpenSettings: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  documents,
  recoveryDrafts,
  settings,
  profile,
  initialSection = 'recent',
  onUpdateSettings,
  onOpenDocument,
  onCreateBlank,
  onCreateFromTemplate,
  onOpenFilePicker,
  onRenameDocument,
  onDuplicateDocument,
  onToggleStar,
  onToggleShare,
  onMoveToTrash,
  onRestoreFromTrash,
  onDeletePermanently,
  onEmptyTrash,
  onRecoverDraft,
  onDiscardDraft,
  onOpenSettings,
}) => {
  const [section, setSection] = useState<DashboardSection>(initialSection);
  const [searchQuery, setSearchQuery] = useState('');
  const [templateCategory, setTemplateCategory] = useState<'All' | 'Career' | 'Academic' | 'Business' | 'Formal'>('All');
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [downloadMenuId, setDownloadMenuId] = useState<string | null>(null);
  const [renamingDoc, setRenamingDoc] = useState<{ id: string; title: string } | null>(null);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = documents;

    if (section === 'trash') {
      list = list.filter((d) => d.trashed);
    } else {
      list = list.filter((d) => !d.trashed);
      if (section === 'starred') list = list.filter((d) => d.starred);
      if (section === 'shared') list = list.filter((d) => d.shared);
      if (section === 'recent') list = [...list].sort((a, b) => b.updatedAt - a.updatedAt);
    }

    if (q) {
      list = list.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.plainTextPreview.toLowerCase().includes(q) ||
          d.fileType.toLowerCase().includes(q),
      );
    }
    return list;
  }, [documents, section, searchQuery]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DOCUMENT_TEMPLATES.filter((t) => {
      const catOk = templateCategory === 'All' || t.category === templateCategory;
      const searchOk =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [templateCategory, searchQuery]);

  const navItems: Array<{ id: DashboardSection; label: string; icon: React.ComponentType<{ className?: string }>; count?: number }> = [
    { id: 'recent', label: 'Recent Documents', icon: Clock },
    { id: 'my', label: 'My Documents', icon: FileText, count: documents.filter((d) => !d.trashed).length },
    { id: 'starred', label: 'Starred Documents', icon: Star, count: documents.filter((d) => !d.trashed && d.starred).length },
    { id: 'shared', label: 'Shared Documents', icon: Share2, count: documents.filter((d) => !d.trashed && d.shared).length },
    { id: 'templates', label: 'Templates', icon: LayoutGrid, count: DOCUMENT_TEMPLATES.length },
    { id: 'trash', label: 'Trash', icon: Trash2, count: documents.filter((d) => d.trashed).length },
  ];

  const formatUpdatedDate = (ts: number) => {
    return new Date(ts).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* TOP NAVIGATION BAR (3-zone contract) */}
      <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
        <BrandLogo size="md" showTagline onClick={() => setSection('recent')} />

        {/* Search Input */}
        <div className="hidden md:flex items-center flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents or templates…"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <OfflineIndicator />
          <PWAInstallButton />

          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, theme: settings.theme === 'dark' ? 'light' : 'dark' })}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Toggle Light / Dark Theme"
            aria-label="Toggle Light / Dark Theme"
          >
            {settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Settings"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            title="User Profile & Account Settings"
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {profile.initials}
            </div>
            <span className="hidden sm:inline text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
              {profile.name}
            </span>
          </button>
        </div>
      </header>

      {/* BODY LAYOUT */}
      <div className="flex flex-1 min-h-0">
        {/* DESKTOP SIDEBAR */}
        <aside className="hidden lg:flex flex-col w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shrink-0">
          <button
            type="button"
            onClick={onCreateBlank}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer mb-4"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>New Blank Document</span>
          </button>

          <nav className="space-y-1 flex-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">{item.count}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <div className="font-semibold text-slate-700 dark:text-slate-300">Offline-Ready Storage</div>
            <p>Documents save automatically to your browser via IndexedDB.</p>
          </div>
        </aside>

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 space-y-6">
          {/* Mobile Search */}
          <div className="md:hidden relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search documents or templates…"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2.5 text-sm"
            />
          </div>

          {/* Recovery Drafts Notice */}
          {recoveryDrafts.length > 0 && (
            <section className="rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-4 space-y-2">
              <div className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                Unsaved Draft Recovery Available
              </div>
              <div className="space-y-2">
                {recoveryDrafts.map((draft) => (
                  <div key={draft.docId} className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-100">
                    <span>
                      <strong>{draft.title}</strong> · Autosaved draft from {new Date(draft.savedAt).toLocaleTimeString()}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onRecoverDraft(draft)}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-700 cursor-pointer"
                      >
                        Recover Draft
                      </button>
                      <button
                        type="button"
                        onClick={() => onDiscardDraft(draft.docId)}
                        className="px-3 py-1.5 rounded-lg border border-amber-400 text-amber-900 dark:text-amber-200 cursor-pointer"
                      >
                        Discard
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* QUICK START ACTION STRIP */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={onCreateBlank}
              className="flex items-center gap-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 transition-colors text-left cursor-pointer"
            >
              <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                <FilePlus2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">New Blank Document</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Start with a clean A4 page</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSection('templates')}
              className="flex items-center gap-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-purple-500 transition-colors text-left cursor-pointer"
            >
              <div className="w-11 h-11 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                <LayoutGrid className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">Create from Template</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">12 ready-made formats</div>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenFilePicker}
              className="flex items-center gap-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 transition-colors text-left cursor-pointer"
            >
              <div className="w-11 h-11 rounded-xl bg-slate-900 dark:bg-slate-700 text-white flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">Open Document</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">DOCX, ODT, HTML, TXT</div>
              </div>
            </button>
          </section>

          {/* TEMPLATES SECTION */}
          {section === 'templates' ? (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 dark:text-white">Document Templates</h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Choose a professional layout and customize every section in the editor.
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
                  {(['All', 'Career', 'Academic', 'Business', 'Formal'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setTemplateCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        templateCategory === cat
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="flex flex-col justify-between p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {tpl.category}
                        </span>
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: tpl.accentColor }}
                        />
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">{tpl.name}</h3>
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {tpl.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onCreateFromTemplate(tpl)}
                      className="mt-4 w-full py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors cursor-pointer"
                    >
                      Use Template
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ) : (
            /* DOCUMENT LIST / CARDS SECTION */
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                    {navItems.find((n) => n.id === section)?.label}
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {filteredDocs.length} document{filteredDocs.length === 1 ? '' : 's'}
                  </p>
                </div>

                {section === 'trash' && filteredDocs.length > 0 && (
                  <button
                    type="button"
                    onClick={onEmptyTrash}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-300 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Empty Trash</span>
                  </button>
                )}
              </div>

              {filteredDocs.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
                  <FolderOpen className="w-10 h-10 text-slate-400 mx-auto" />
                  <div className="text-base font-semibold text-slate-900 dark:text-white">
                    {searchQuery ? 'No matching documents found' : 'No documents in this view'}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    {section === 'trash'
                      ? 'Deleted documents appear here so you can restore them anytime.'
                      : 'Create a new blank document, pick a template, or open an existing DOCX, ODT, HTML, or TXT file.'}
                  </p>
                  {section !== 'trash' && (
                    <div className="pt-2 flex justify-center gap-3">
                      <button
                        type="button"
                        onClick={onCreateBlank}
                        className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer"
                      >
                        Create Blank Document
                      </button>
                      <button
                        type="button"
                        onClick={() => setSection('templates')}
                        className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        Browse Templates
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredDocs.map((doc) => (
                    <article
                      key={doc.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-blue-500/70 transition-colors relative"
                    >
                      <div
                        onClick={() => {
                          if (!doc.trashed) onOpenDocument(doc);
                        }}
                        className={doc.trashed ? '' : 'cursor-pointer'}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                            {doc.title}
                          </h3>
                          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                            {!doc.trashed && (
                              <button
                                type="button"
                                onClick={() => onToggleStar(doc)}
                                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                title={doc.starred ? 'Remove Star' : 'Star Document'}
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    doc.starred ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                                  }`}
                                />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMenuId(activeMenuId === doc.id ? null : doc.id);
                                setDownloadMenuId(null);
                              }}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              aria-label="Document options"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          <span className="uppercase font-semibold text-blue-600 dark:text-blue-400">{doc.fileType}</span>
                          <span aria-hidden="true">·</span>
                          <span>{doc.wordCount} words</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatUpdatedDate(doc.updatedAt)}</span>
                        </div>

                        <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed min-h-[3.6em]">
                          {doc.plainTextPreview || 'Empty document — click to start writing.'}
                        </p>
                      </div>

                      {/* Card Footer Actions */}
                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        {doc.trashed ? (
                          <div className="flex items-center gap-2 w-full">
                            <button
                              type="button"
                              onClick={() => onRestoreFromTrash(doc)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Restore</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeletePermanently(doc.id)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete Forever</span>
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => onOpenDocument(doc)}
                              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                            >
                              Open in Editor
                            </button>
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => {
                                  setDownloadMenuId(downloadMenuId === doc.id ? null : doc.id);
                                  setActiveMenuId(null);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Download</span>
                              </button>
                              {downloadMenuId === doc.id && (
                                <div className="absolute right-0 bottom-full mb-1 w-40 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1 z-30">
                                  {(['docx', 'pdf', 'txt', 'html', 'odt'] as const).map((fmt) => (
                                    <button
                                      key={fmt}
                                      type="button"
                                      onClick={() => {
                                        setDownloadMenuId(null);
                                        void exportDocumentByFormat(doc, fmt);
                                      }}
                                      className="w-full text-left px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 uppercase cursor-pointer"
                                    >
                                      Export .{fmt}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </>
                        )}
                      </div>

                      {/* Card More Options Dropdown */}
                      {activeMenuId === doc.id && (
                        <div className="absolute right-4 top-12 w-44 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 z-30">
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingDoc({ id: doc.id, title: doc.title });
                              setActiveMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Rename</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDuplicateDocument(doc);
                              setActiveMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Duplicate</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onToggleShare(doc);
                              setActiveMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>{doc.shared ? 'Unmark Shared' : 'Mark as Shared'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onMoveToTrash(doc);
                              setActiveMenuId(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Move to Trash</span>
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR (<= 15% viewport height) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center px-1">
        {(
          [
            ['recent', 'Recent', Clock],
            ['my', 'Docs', FileText],
            ['starred', 'Starred', Star],
            ['templates', 'Templates', LayoutGrid],
            ['trash', 'Trash', Trash2],
          ] as Array<[DashboardSection, string, React.ComponentType<{ className?: string }>]>
        ).map(([id, label, Icon]) => {
          const active = section === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className={`flex flex-col items-center justify-center min-h-[44px] text-[10px] font-medium cursor-pointer ${
                active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* RENAME MODAL */}
      {renamingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (renamingDoc.title.trim()) {
                onRenameDocument(renamingDoc.id, renamingDoc.title.trim());
              }
              setRenamingDoc(null);
            }}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl space-y-4"
          >
            <h3 className="text-sm font-bold">Rename Document</h3>
            <input
              type="text"
              autoFocus
              value={renamingDoc.title}
              onChange={(e) => setRenamingDoc({ ...renamingDoc, title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRenamingDoc(null)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer">
                Rename
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
