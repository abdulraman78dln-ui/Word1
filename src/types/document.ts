export type PageSizeKey = 'A4' | 'A3' | 'Letter' | 'Legal';
export type PageOrientation = 'portrait' | 'landscape';
export type PageMarginsPreset = 'normal' | 'narrow' | 'moderate' | 'wide';
export type PageBorderStyle = 'none' | 'thin' | 'double' | 'accent';
export type PageNumberPosition = 'bottom-center' | 'bottom-right' | 'top-right';
export type DocumentFileType = 'docx' | 'iwdoc' | 'txt' | 'html' | 'odt';

export interface PageSettings {
  pageSize: PageSizeKey;
  orientation: PageOrientation;
  margins: PageMarginsPreset;
  columns: 1 | 2 | 3;
  pageBorder: PageBorderStyle;
  pageBackground: string;
  headerText: string;
  footerText: string;
  showPageNumbers: boolean;
  pageNumberPosition: PageNumberPosition;
}

export interface FootnoteItem {
  id: string;
  number: number;
  text: string;
}

export interface CitationItem {
  id: string;
  author: string;
  title: string;
  year: string;
  publisher?: string;
  style: 'APA' | 'MLA' | 'IEEE';
}

export interface DocumentReferences {
  footnotes: FootnoteItem[];
  endnotes: FootnoteItem[];
  citations: CitationItem[];
}

export interface DocumentComment {
  id: string;
  author: string;
  text: string;
  quote: string;
  createdAt: number;
  resolved: boolean;
}

export interface CustomTextStyle {
  id: string;
  name: string;
  fontFamily: string;
  fontSize: string;
  color: string;
  bold: boolean;
  italic: boolean;
}

export interface WordDocument {
  id: string;
  title: string;
  content: string;
  plainTextPreview: string;
  fileType: DocumentFileType;
  starred: boolean;
  shared: boolean;
  trashed: boolean;
  createdAt: number;
  updatedAt: number;
  wordCount: number;
  charCount: number;
  pageSettings: PageSettings;
  references: DocumentReferences;
  comments: DocumentComment[];
  customStyles?: CustomTextStyle[];
}

export interface RecoveryDraft {
  docId: string;
  title: string;
  content: string;
  pageSettings: PageSettings;
  savedAt: number;
}

export type ThemeMode = 'light' | 'dark';
export type AccentTheme = 'blue' | 'purple' | 'teal' | 'crimson' | 'slate';
export type UIFontScale = 'compact' | 'default' | 'comfortable';
export type VoiceLanguage = 'en-US' | 'hi-IN' | 'en-IN';

export interface AppSettings {
  theme: ThemeMode;
  accent: AccentTheme;
  uiFontSize: UIFontScale;
  autoSaveIntervalMs: number;
  spellCheck: boolean;
  defaultPageSize: PageSizeKey;
  voiceLanguage: VoiceLanguage;
  voiceFeedback: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  initials: string;
}

export const DEFAULT_PAGE_SETTINGS: PageSettings = {
  pageSize: 'A4',
  orientation: 'portrait',
  margins: 'normal',
  columns: 1,
  pageBorder: 'none',
  pageBackground: '#FFFFFF',
  headerText: '',
  footerText: '',
  showPageNumbers: true,
  pageNumberPosition: 'bottom-center',
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  accent: 'blue',
  uiFontSize: 'default',
  autoSaveIntervalMs: 1200,
  spellCheck: true,
  defaultPageSize: 'A4',
  voiceLanguage: 'en-US',
  voiceFeedback: true,
};

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Azad Idrishi',
  email: 'writer@idrishis.word',
  role: 'Document Author',
  initials: 'AI',
};

export const PAGE_DIMENSIONS_MM: Record<PageSizeKey, { width: number; height: number; label: string }> = {
  A4: { width: 210, height: 297, label: 'A4 (210 × 297 mm)' },
  A3: { width: 297, height: 420, label: 'A3 (297 × 420 mm)' },
  Letter: { width: 215.9, height: 279.4, label: 'Letter (8.5 × 11 in)' },
  Legal: { width: 215.9, height: 355.6, label: 'Legal (8.5 × 14 in)' },
};

export const MARGIN_PRESETS_PX: Record<PageMarginsPreset, { top: number; right: number; bottom: number; left: number; label: string; mmLabel: string }> = {
  normal: { top: 72, right: 72, bottom: 72, left: 72, label: 'Normal', mmLabel: '25.4 mm all sides' },
  narrow: { top: 36, right: 36, bottom: 36, left: 36, label: 'Narrow', mmLabel: '12.7 mm all sides' },
  moderate: { top: 72, right: 54, bottom: 72, left: 54, label: 'Moderate', mmLabel: '25.4 / 19.1 mm' },
  wide: { top: 72, right: 108, bottom: 72, left: 108, label: 'Wide', mmLabel: '25.4 / 38.1 mm' },
};
