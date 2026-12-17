import React, { useState } from 'react';
import {
  Check,
  Database,
  Download,
  Monitor,
  Moon,
  Shield,
  Sun,
  Trash2,
  User,
  Volume2,
  X,
} from 'lucide-react';
import {
  type AccentTheme,
  type AppSettings,
  type PageSizeKey,
  type UIFontScale,
  type UserProfile,
  type VoiceLanguage,
  type WordDocument,
} from '../types/document';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  profile: UserProfile;
  onUpdateProfile: (next: UserProfile) => void;
  documents: WordDocument[];
  onClearAllData: () => Promise<void>;
}

const ACCENT_OPTIONS: Array<{ id: AccentTheme; label: string; swatch: string }> = [
  { id: 'blue', label: 'Royal Blue', swatch: '#2563EB' },
  { id: 'purple', label: 'Studio Purple', swatch: '#6D28D9' },
  { id: 'teal', label: 'Deep Teal', swatch: '#0F766E' },
  { id: 'crimson', label: 'Crimson', swatch: '#BE123C' },
  { id: 'slate', label: 'Graphite', swatch: '#334155' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  settings,
  onUpdateSettings,
  profile,
  onUpdateProfile,
  documents,
  onClearAllData,
}) => {
  const [activeSection, setActiveSection] = useState<'appearance' | 'editor' | 'voice' | 'profile' | 'data'>('appearance');
  const [confirmReset, setConfirmReset] = useState(false);
  const [localName, setLocalName] = useState(profile.name);
  const [localEmail, setLocalEmail] = useState(profile.email);
  const [localRole, setLocalRole] = useState(profile.role);
  const [profileSaved, setProfileSaved] = useState(false);

  if (!open) return null;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = localName.trim() || 'Writer';
    const words = trimmedName.split(/\s+/).filter(Boolean);
    const initials = words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : trimmedName.slice(0, 2).toUpperCase();
    onUpdateProfile({
      name: trimmedName,
      email: localEmail.trim() || 'writer@idrishis.word',
      role: localRole.trim() || 'Document Author',
      initials,
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleExportWorkspace = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'Idrishis Word',
      profile,
      settings,
      documents,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `idrishis-word-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs iw-no-print">
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Workspace Settings</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Customize appearance, voice commands, profile, and local storage controls.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-1 min-h-0 flex-col md:flex-row">
          <nav className="flex md:flex-col gap-1 p-3 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 md:w-52 overflow-x-auto shrink-0">
            {[
              { id: 'appearance', label: 'Appearance', icon: Sun },
              { id: 'editor', label: 'Editor & Page', icon: Monitor },
              { id: 'voice', label: 'Voice Commands', icon: Volume2 },
              { id: 'profile', label: 'User Profile', icon: User },
              { id: 'data', label: 'Storage & Privacy', icon: Shield },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id as typeof activeSection)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {activeSection === 'appearance' && (
              <>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Theme Mode</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, theme: 'light' })}
                      className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        settings.theme === 'light'
                          ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <Sun className="w-5 h-5 text-amber-500" />
                      <div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">Light Theme</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">Crisp daylight paper contrast</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, theme: 'dark' })}
                      className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        settings.theme === 'dark'
                          ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <Moon className="w-5 h-5 text-indigo-400" />
                      <div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">Dark Theme</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">Low-glare slate workspace</div>
                      </div>
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Accent Color</h3>
                  <div className="flex flex-wrap gap-2.5">
                    {ACCENT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, accent: opt.id })}
                        className={`flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                          settings.accent === opt.id
                            ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: opt.swatch }} />
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Interface Text Size</h3>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(['compact', 'default', 'comfortable'] as UIFontScale[]).map((scale) => (
                      <button
                        key={scale}
                        type="button"
                        onClick={() => onUpdateSettings({ ...settings, uiFontSize: scale })}
                        className={`px-3 py-2.5 rounded-lg border text-xs font-semibold capitalize cursor-pointer ${
                          settings.uiFontSize === scale
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {scale}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {activeSection === 'editor' && (
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Default Page Size for New Documents
                  </label>
                  <select
                    value={settings.defaultPageSize}
                    onChange={(e) => onUpdateSettings({ ...settings, defaultPageSize: e.target.value as PageSizeKey })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="A4">A4 (210 × 297 mm)</option>
                    <option value="A3">A3 (297 × 420 mm)</option>
                    <option value="Letter">Letter (8.5 × 11 in)</option>
                    <option value="Legal">Legal (8.5 × 14 in)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Auto-Save Debounce Delay
                  </label>
                  <select
                    value={settings.autoSaveIntervalMs}
                    onChange={(e) => onUpdateSettings({ ...settings, autoSaveIntervalMs: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value={800}>Fast (0.8 seconds)</option>
                    <option value={1200}>Balanced (1.2 seconds)</option>
                    <option value={2500}>Relaxed (2.5 seconds)</option>
                  </select>
                </div>

                <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">Browser Spell Check</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Underline misspelled words directly inside the document canvas.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.spellCheck}
                    onChange={(e) => onUpdateSettings({ ...settings, spellCheck: e.target.checked })}
                    className="w-4 h-4 accent-blue-600"
                  />
                </label>
              </div>
            )}

            {activeSection === 'voice' && (
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Speech Recognition Language
                  </label>
                  <select
                    value={settings.voiceLanguage}
                    onChange={(e) => onUpdateSettings({ ...settings, voiceLanguage: e.target.value as VoiceLanguage })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="en-US">English (US / Global)</option>
                    <option value="hi-IN">Hindi (हिन्दी)</option>
                    <option value="en-IN">Hinglish / Indian English</option>
                  </select>
                </div>

                <label className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">Spoken Audio Confirmation</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Speak short confirmations using Speech Synthesis after executing voice commands.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.voiceFeedback}
                    onChange={(e) => onUpdateSettings({ ...settings, voiceFeedback: e.target.checked })}
                    className="w-4 h-4 accent-blue-600"
                  />
                </label>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
                  <p className="font-semibold text-slate-900 dark:text-white">Privacy Guarantee</p>
                  <p>
                    Voice recognition only activates when you click the microphone button. Idrishis Word never records audio continuously in the background.
                  </p>
                </div>
              </div>
            )}

            {activeSection === 'profile' && (
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="flex items-center gap-4 pb-2">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 text-white font-bold text-lg flex items-center justify-center shrink-0">
                    {profile.initials}
                  </div>
                  <div>
                    <div className="text-base font-semibold text-slate-900 dark:text-white">{profile.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{profile.email} · {profile.role}</div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Display Name</label>
                  <input
                    type="text"
                    value={localName}
                    onChange={(e) => setLocalName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
                  <input
                    type="email"
                    value={localEmail}
                    onChange={(e) => setLocalEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Author Role (for Comments &amp; Review)</label>
                  <input
                    type="text"
                    value={localRole}
                    onChange={(e) => setLocalRole(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    Save Profile
                  </button>
                  {profileSaved && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      <Check className="w-3.5 h-3.5" /> Saved locally
                    </span>
                  )}
                </div>
              </form>
            )}

            {activeSection === 'data' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                    <Database className="w-4 h-4 text-blue-600" />
                    <span>Offline IndexedDB Storage Active</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    All {documents.length} documents and crash-recovery drafts are stored privately in your browser’s IndexedDB. You can work completely offline without creating an account.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleExportWorkspace}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export Workspace Backup (.json)</span>
                  </button>
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                  <h4 className="text-sm font-semibold text-rose-600 dark:text-rose-400 mb-1">Danger Zone</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                    Permanently erase all documents, drafts, and preferences stored on this device.
                  </p>
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-rose-300 dark:border-rose-800 text-sm font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete All Local Data</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await onClearAllData();
                          setConfirmReset(false);
                          onClose();
                        }}
                        className="px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 cursor-pointer"
                      >
                        Confirm Erase Everything
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
