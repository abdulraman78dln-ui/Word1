import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import FontFamily from '@tiptap/extension-font-family';
import Link from '@tiptap/extension-link';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import Placeholder from '@tiptap/extension-placeholder';
import CharacterCount from '@tiptap/extension-character-count';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  Bold,
  BookOpen,
  Calendar,
  Check,
  CheckCheck,
  ChevronDown,
  Clipboard,
  ClipboardPaste,
  Columns,
  Copy,
  Download,
  Eye,
  FilePlus2,
  FileText,
  FolderOpen,
  Hash,
  Highlighter,
  Image as ImageIcon,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Layout,
  Link2,
  List,
  ListOrdered,
  ListTree,
  Maximize2,
  MessageSquarePlus,
  Mic,
  Minimize2,
  Moon,
  Paintbrush,
  PanelLeft,
  Pilcrow,
  Printer,
  Redo2,
  RemoveFormatting,
  Replace,
  Ruler,
  Save,
  Scissors,
  Search,
  SeparatorHorizontal,
  Settings,
  Shapes,
  Sparkles,
  Square,
  Strikethrough,
  Subscript as SubscriptIcon,
  Sun,
  Superscript as SuperscriptIcon,
  Table as TableIcon,
  Trash2,
  Type,
  Underline as UnderlineIcon,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ClearTextStyleHelper,
  CommentMark,
  CustomParagraph,
  FontSize,
  PageBreak,
  ResizableImage,
  ShapeNode,
  TextBoxNode,
  TrackDeleteMark,
  TrackInsertMark,
} from './extensions';
import {
  MARGIN_PRESETS_PX,
  PAGE_DIMENSIONS_MM,
  type AppSettings,
  type CustomTextStyle,
  type PageBorderStyle,
  type PageMarginsPreset,
  type PageNumberPosition,
  type PageSizeKey,
  type UserProfile,
  type WordDocument,
} from '../types/document';
import { exportDocumentByFormat, sanitizeDocumentHtml } from '../services/fileService';
import { clearRecoveryDraft, saveRecoveryDraft } from '../services/storageService';
import { BrandLogo, OfflineIndicator, PWAInstallButton } from '../components/BrandLogo';
import { AIAssistantPanel } from '../components/AIAssistantPanel';
import { VoiceAssistantModal } from '../components/VoiceAssistantModal';
import type { ParsedVoiceAction, RibbonTabKey } from '../services/voiceCommandEngine';

interface WordEditorProps {
  document: WordDocument;
  settings: AppSettings;
  profile: UserProfile;
  onUpdateSettings: (next: AppSettings) => void;
  onSaveDocument: (doc: WordDocument) => Promise<WordDocument>;
  onBackToDashboard: () => void;
  onCreateBlank: () => void;
  onOpenFilePicker: () => void;
  onOpenTemplates: () => void;
  onOpenSettings: () => void;
}

const FONT_FAMILIES = [
  { label: 'Plus Jakarta Sans', value: 'Plus Jakarta Sans, sans-serif' },
  { label: 'DM Sans', value: 'DM Sans, sans-serif' },
  { label: 'Source Serif 4', value: 'Source Serif 4, serif' },
  { label: 'Lora', value: 'Lora, serif' },
  { label: 'Merriweather', value: 'Merriweather, serif' },
  { label: 'JetBrains Mono', value: 'JetBrains Mono, monospace' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'Times New Roman', value: 'Times New Roman, serif' },
];

const FONT_SIZES = ['10px', '11px', '12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px', '36px', '48px'];
const SYMBOLS = ['©', '®', '™', '§', '¶', '°', '±', '×', '÷', '≈', '≠', '≤', '≥', '→', '←', '↑', '↓', '•', '★', '✓', '€', '£', '₹', '¥'];
const PAGE_BACKGROUNDS = [
  { label: 'Pure White', hex: '#FFFFFF' },
  { label: 'Warm Cream', hex: '#FFFDF7' },
  { label: 'Cool Paper', hex: '#F8FAFC' },
  { label: 'Soft Azure', hex: '#EFF6FF' },
  { label: 'Soft Lavender', hex: '#F5F3FF' },
];

interface FormatPainterState {
  active: boolean;
  marks: {
    bold: boolean;
    italic: boolean;
    underline: boolean;
    strike: boolean;
    color?: string;
    highlight?: string;
    fontFamily?: string;
    fontSize?: string;
  } | null;
}

export const WordEditor: React.FC<WordEditorProps> = ({
  document: activeDoc,
  settings,
  profile,
  onUpdateSettings,
  onSaveDocument,
  onBackToDashboard,
  onCreateBlank,
  onOpenFilePicker,
  onOpenTemplates,
  onOpenSettings,
}) => {
  const [docState, setDocState] = useState<WordDocument>(activeDoc);
  const [activeTab, setActiveTab] = useState<RibbonTabKey>('home');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const [zoom, setZoom] = useState<number>(100);
  const [showRuler, setShowRuler] = useState<boolean>(true);
  const [showNavPane, setShowNavPane] = useState<boolean>(true);
  const [readMode, setReadMode] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [mobileRibbonOpen, setMobileRibbonOpen] = useState<boolean>(false);

  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showSymbolPicker, setShowSymbolPicker] = useState(false);
  const [showShapePicker, setShowShapePicker] = useState(false);
  const [showFindBar, setShowFindBar] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [findMatchesInfo, setFindMatchesInfo] = useState<string>('');
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [showCommentsSidebar, setShowCommentsSidebar] = useState(false);
  const [trackChangesOn, setTrackChangesOn] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals for Insert Link, Image URL, Citation, Custom Style, Save As
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrlInput, setLinkUrlInput] = useState('https://');
  const [citationModalOpen, setCitationModalOpen] = useState(false);
  const [citationForm, setCitationForm] = useState({ author: '', title: '', year: '2026', publisher: '', style: 'APA' as 'APA' | 'MLA' | 'IEEE' });
  const [customStyleModalOpen, setCustomStyleModalOpen] = useState(false);
  const [customStyleForm, setCustomStyleForm] = useState({ name: 'Callout Accent', fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: '18px', color: '#1D4ED8', bold: true, italic: false });
  const [saveAsModalOpen, setSaveAsModalOpen] = useState(false);
  const [saveAsTitle, setSaveAsTitle] = useState(activeDoc.title);
  const [formatPainter, setFormatPainter] = useState<FormatPainterState>({ active: false, marks: null });

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const imageUploadRef = useRef<HTMLInputElement | null>(null);
  const saveTimeoutRef = useRef<number | null>(null);
  const docStateRef = useRef<WordDocument>(activeDoc);
  docStateRef.current = docState;

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        paragraph: false,
      }),
      CustomParagraph,
      ClearTextStyleHelper,
      FontSize,
      FontFamily,
      Underline,
      Color,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({
        openOnClick: false,
        validate: (href) => /^https?:\/\//i.test(href) || /^mailto:/i.test(href),
      }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      ResizableImage,
      Subscript,
      Superscript,
      Placeholder.configure({
        placeholder: 'Start writing your document, or click the microphone to dictate…',
      }),
      CharacterCount,
      PageBreak,
      TextBoxNode,
      ShapeNode,
      CommentMark,
      TrackInsertMark,
      TrackDeleteMark,
    ],
    content: activeDoc.content,
    editable: !readMode,
    editorProps: {
      attributes: {
        class: 'iw-prosemirror',
        spellcheck: settings.spellCheck ? 'true' : 'false',
      },
      handleTextInput(view, from, to, text) {
        if (trackChangesOn && editor) {
          const mark = editor.schema.marks.trackInsert;
          if (mark) {
            const tr = view.state.tr.insertText(text, from, to).addMark(from, from + text.length, mark.create());
            view.dispatch(tr);
            return true;
          }
        }
        return false;
      },
    },
    onUpdate({ editor: ed }) {
      const html = ed.getHTML();
      setSaveStatus('saving');
      setDocState((prev) => {
        const next = { ...prev, content: html };
        void saveRecoveryDraft({
          docId: next.id,
          title: next.title,
          content: html,
          pageSettings: next.pageSettings,
          savedAt: Date.now(),
        });
        return next;
      });
    },
  });

  // Sync incoming document if user switches documents
  useEffect(() => {
    setDocState(activeDoc);
    setSaveAsTitle(activeDoc.title);
    if (editor && editor.getHTML() !== activeDoc.content) {
      editor.commands.setContent(activeDoc.content, false);
    }
    setSaveStatus('saved');
  }, [activeDoc.id]);

  // Update editable/spellcheck dynamically
  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!readMode);
    editor.setOptions({
      editorProps: {
        attributes: {
          class: 'iw-prosemirror',
          spellcheck: settings.spellCheck ? 'true' : 'false',
        },
      },
    });
  }, [editor, readMode, settings.spellCheck]);

  // Debounced auto-save to IndexedDB
  useEffect(() => {
    if (saveStatus !== 'saving') return;
    if (saveTimeoutRef.current) {
      window.clearTimeout(saveTimeoutRef.current);
    }
    saveTimeoutRef.current = window.setTimeout(async () => {
      const saved = await onSaveDocument(docStateRef.current);
      await clearRecoveryDraft(saved.id);
      setSaveStatus('saved');
    }, settings.autoSaveIntervalMs);

    return () => {
      if (saveTimeoutRef.current) {
        window.clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [docState, saveStatus, settings.autoSaveIntervalMs, onSaveDocument]);

  // Format Painter application on selection change
  useEffect(() => {
    if (!editor || !formatPainter.active || !formatPainter.marks) return;
    const handleMouseUp = () => {
      const { empty } = editor.state.selection;
      if (empty) return;
      const m = formatPainter.marks!;
      const chain = editor.chain().focus();
      if (m.bold) chain.setBold(); else chain.unsetBold();
      if (m.italic) chain.setItalic(); else chain.unsetItalic();
      if (m.underline) chain.setUnderline(); else chain.unsetUnderline();
      if (m.strike) chain.setStrike(); else chain.unsetStrike();
      if (m.color) chain.setColor(m.color);
      if (m.fontFamily) chain.setFontFamily(m.fontFamily);
      if (m.fontSize) chain.setFontSize(m.fontSize);
      if (m.highlight) chain.setHighlight({ color: m.highlight });
      chain.run();
      setFormatPainter({ active: false, marks: null });
      notify('Formatting applied');
    };
    const dom = editor.view.dom;
    dom.addEventListener('mouseup', handleMouseUp);
    return () => dom.removeEventListener('mouseup', handleMouseUp);
  }, [editor, formatPainter, notify]);

  const handleManualSave = useCallback(async () => {
    setSaveStatus('saving');
    const saved = await onSaveDocument(docStateRef.current);
    await clearRecoveryDraft(saved.id);
    setSaveStatus('saved');
    notify('Document saved locally');
  }, [onSaveDocument, notify]);

  // Keyboard shortcuts (Ctrl+S, Ctrl+F, Ctrl+P)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleManualSave();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setShowFindBar(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        window.print();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleManualSave]);

  const updateDocMeta = (patch: Partial<WordDocument>) => {
    setSaveStatus('saving');
    setDocState((prev) => ({ ...prev, ...patch }));
  };

  const updatePageSettings = (patch: Partial<WordDocument['pageSettings']>) => {
    setSaveStatus('saving');
    setDocState((prev) => ({
      ...prev,
      pageSettings: { ...prev.pageSettings, ...patch },
    }));
  };

  // Extract headings for Navigation Pane & TOC
  const headings = useMemo(() => {
    if (!docState.content) return [];
    const parser = new DOMParser();
    const parsed = parser.parseFromString(docState.content, 'text/html');
    const els = Array.from(parsed.querySelectorAll('h1, h2, h3'));
    return els.map((el, idx) => ({
      index: idx,
      level: Number(el.tagName.slice(1)),
      text: (el.textContent || 'Untitled Heading').trim(),
    }));
  }, [docState.content]);

  const wordCount = editor?.storage.characterCount?.words() ?? docState.wordCount;
  const charCount = editor?.storage.characterCount?.characters() ?? docState.charCount;
  const estimatedPages = Math.max(1, Math.ceil(wordCount / 420) + (docState.content.match(/iw-page-break/g)?.length ?? 0));

  const pageSizeMm = PAGE_DIMENSIONS_MM[docState.pageSettings.pageSize];
  const isLandscape = docState.pageSettings.orientation === 'landscape';
  const sheetWidthPx = Math.round(((isLandscape ? pageSizeMm.height : pageSizeMm.width) / 25.4) * 96);
  const sheetMinHeightPx = Math.round(((isLandscape ? pageSizeMm.width : pageSizeMm.height) / 25.4) * 96);
  const marginPx = MARGIN_PRESETS_PX[docState.pageSettings.margins];

  const activeFontSize = (editor?.getAttributes('textStyle').fontSize as string) || '16px';
  const activeFontFamily = (editor?.getAttributes('textStyle').fontFamily as string) || 'Plus Jakarta Sans, sans-serif';

  const stepFontSize = (delta: number) => {
    if (!editor) return;
    const current = parseInt(activeFontSize, 10) || 16;
    const next = Math.max(8, Math.min(72, current + delta));
    editor.chain().focus().setFontSize(`${next}px`).run();
  };

  const handleToggleFormatPainter = () => {
    if (!editor) return;
    if (formatPainter.active) {
      setFormatPainter({ active: false, marks: null });
      return;
    }
    const textStyle = editor.getAttributes('textStyle');
    const highlight = editor.getAttributes('highlight');
    setFormatPainter({
      active: true,
      marks: {
        bold: editor.isActive('bold'),
        italic: editor.isActive('italic'),
        underline: editor.isActive('underline'),
        strike: editor.isActive('strike'),
        color: textStyle.color as string | undefined,
        fontFamily: textStyle.fontFamily as string | undefined,
        fontSize: textStyle.fontSize as string | undefined,
        highlight: highlight.color as string | undefined,
      },
    });
    notify('Select destination text to apply formatting');
  };

  const handleClipboardOp = async (op: 'cut' | 'copy' | 'paste') => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const selected = editor.state.doc.textBetween(from, to, '\n');

    if (op === 'copy' || op === 'cut') {
      if (!selected) {
        notify('Select text first');
        return;
      }
      try {
        await navigator.clipboard.writeText(selected);
        if (op === 'cut') {
          editor.chain().focus().deleteSelection().run();
          notify('Cut to clipboard');
        } else {
          notify('Copied to clipboard');
        }
      } catch {
        notify('Use Ctrl+C / Ctrl+X for system clipboard');
      }
      return;
    }

    if (op === 'paste') {
      try {
        const text = await navigator.clipboard.readText();
        if (text) {
          editor.chain().focus().insertContent(text).run();
        }
      } catch {
        notify('Browser blocked clipboard read — press Ctrl+V / Cmd+V');
      }
    }
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    if (!file.type.startsWith('image/')) {
      notify('Please select a valid image file (PNG, JPG, WebP, SVG).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify('Image must be under 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        editor.chain().focus().setImage({ src: reader.result, alt: file.name }).run();
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleFindNext = () => {
    if (!editor || !findQuery.trim()) return;
    const docText = editor.getText();
    const regex = new RegExp(findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const matches = [...docText.matchAll(regex)];
    setFindMatchesInfo(`${matches.length} match${matches.length === 1 ? '' : 'es'} found`);
    if (matches.length === 0) return;

    // Select first occurrence in ProseMirror text nodes
    let found = false;
    editor.state.doc.descendants((node, pos) => {
      if (found || !node.isText || !node.text) return;
      const idx = node.text.toLowerCase().indexOf(findQuery.toLowerCase());
      if (idx !== -1 && pos + idx >= editor.state.selection.to) {
        editor.chain().focus().setTextSelection({ from: pos + idx, to: pos + idx + findQuery.length }).run();
        found = true;
      }
    });
    if (!found) {
      editor.state.doc.descendants((node, pos) => {
        if (found || !node.isText || !node.text) return;
        const idx = node.text.toLowerCase().indexOf(findQuery.toLowerCase());
        if (idx !== -1) {
          editor.chain().focus().setTextSelection({ from: pos + idx, to: pos + idx + findQuery.length }).run();
          found = true;
        }
      });
    }
  };

  const handleReplaceCurrent = () => {
    if (!editor || !findQuery.trim()) return;
    const { from, to } = editor.state.selection;
    const current = editor.state.doc.textBetween(from, to);
    if (current.toLowerCase() === findQuery.toLowerCase()) {
      editor.chain().focus().insertContentAt({ from, to }, replaceQuery).run();
      notify('Replaced occurrence');
    } else {
      handleFindNext();
    }
  };

  const handleReplaceAll = () => {
    if (!editor || !findQuery.trim()) return;
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const html = editor.getHTML();
    const parser = new DOMParser();
    const parsed = parser.parseFromString(html, 'text/html');
    const walker = document.createTreeWalker(parsed.body, NodeFilter.SHOW_TEXT);
    let count = 0;
    let node: Node | null;
    const regex = new RegExp(escaped, 'gi');
    while ((node = walker.nextNode())) {
      const val = node.nodeValue ?? '';
      const matches = val.match(regex);
      if (matches) {
        count += matches.length;
        node.nodeValue = val.replace(regex, replaceQuery);
      }
    }
    if (count > 0) {
      editor.commands.setContent(sanitizeDocumentHtml(parsed.body.innerHTML), true);
      setFindMatchesInfo(`Replaced ${count} occurrence${count === 1 ? '' : 's'}`);
    } else {
      setFindMatchesInfo('0 matches found');
    }
  };

  const handleInsertToc = () => {
    if (!editor) return;
    if (headings.length === 0) {
      notify('Add Heading 1, 2, or 3 blocks first to generate a Table of Contents.');
      return;
    }
    const items = headings
      .map((h) => `<li style="margin-left: ${(h.level - 1) * 16}px">${h.text}</li>`)
      .join('');
    editor
      .chain()
      .focus()
      .insertContent(`<h2>Table of Contents</h2><ul>${items}</ul><p></p>`)
      .run();
    notify('Table of Contents inserted');
  };

  const handleAddFootnote = () => {
    if (!editor) return;
    const text = window.prompt('Enter footnote text:');
    if (!text?.trim()) return;
    const nextNum = docState.references.footnotes.length + 1;
    editor.chain().focus().insertContent(`<sup>[${nextNum}]</sup>`).run();
    updateDocMeta({
      references: {
        ...docState.references,
        footnotes: [...docState.references.footnotes, { id: crypto.randomUUID(), number: nextNum, text: text.trim() }],
      },
    });
    notify(`Footnote [${nextNum}] added`);
  };

  const handleAddEndnote = () => {
    if (!editor) return;
    const text = window.prompt('Enter endnote text:');
    if (!text?.trim()) return;
    const nextNum = docState.references.endnotes.length + 1;
    editor.chain().focus().insertContent(`<sup>(${nextNum})</sup>`).run();
    updateDocMeta({
      references: {
        ...docState.references,
        endnotes: [...docState.references.endnotes, { id: crypto.randomUUID(), number: nextNum, text: text.trim() }],
      },
    });
    notify(`Endnote (${nextNum}) added`);
  };

  const handleInsertBibliography = () => {
    if (!editor) return;
    if (docState.references.citations.length === 0) {
      notify('Add at least one citation first.');
      return;
    }
    const entries = docState.references.citations
      .map((c) => {
        if (c.style === 'MLA') return `<li>${c.author}. <em>${c.title}</em>. ${c.publisher || 'Academic Press'}, ${c.year}.</li>`;
        if (c.style === 'IEEE') return `<li>${c.author}, "${c.title}," ${c.publisher || 'Press'}, ${c.year}.</li>`;
        return `<li>${c.author} (${c.year}). <em>${c.title}</em>. ${c.publisher || ''}.</li>`;
      })
      .join('');
    editor.chain().focus().insertContent(`<h2>Bibliography</h2><ol>${entries}</ol>`).run();
    notify('Bibliography inserted');
  };

  const handleAddComment = () => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const quote = editor.state.doc.textBetween(from, to, ' ').trim();
    const commentText = window.prompt(quote ? `Comment on "${quote.slice(0, 40)}":` : 'Add review comment:');
    if (!commentText?.trim()) return;
    const commentId = crypto.randomUUID();
    if (quote) {
      editor.chain().focus().setComment(commentId).run();
    }
    updateDocMeta({
      comments: [
        ...docState.comments,
        {
          id: commentId,
          author: profile.name,
          text: commentText.trim(),
          quote: quote || 'General document note',
          createdAt: Date.now(),
          resolved: false,
        },
      ],
    });
    setShowCommentsSidebar(true);
    notify('Comment added');
  };

  const handleAcceptAllTrackChanges = () => {
    if (!editor) return;
    const parser = new DOMParser();
    const parsed = parser.parseFromString(editor.getHTML(), 'text/html');
    parsed.querySelectorAll('del.iw-track-delete').forEach((el) => el.remove());
    parsed.querySelectorAll('ins.iw-track-insert').forEach((el) => {
      el.replaceWith(...Array.from(el.childNodes));
    });
    editor.commands.setContent(sanitizeDocumentHtml(parsed.body.innerHTML), true);
    notify('Accepted all tracked changes');
  };

  const handleRejectAllTrackChanges = () => {
    if (!editor) return;
    const parser = new DOMParser();
    const parsed = parser.parseFromString(editor.getHTML(), 'text/html');
    parsed.querySelectorAll('ins.iw-track-insert').forEach((el) => el.remove());
    parsed.querySelectorAll('del.iw-track-delete').forEach((el) => {
      el.replaceWith(...Array.from(el.childNodes));
    });
    editor.commands.setContent(sanitizeDocumentHtml(parsed.body.innerHTML), true);
    notify('Rejected all tracked changes');
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  };

  const handleVoiceAction = (action: ParsedVoiceAction) => {
    if (!editor) return;
    switch (action.type) {
      case 'new_document':
        onCreateBlank();
        break;
      case 'open_document':
        onOpenFilePicker();
        break;
      case 'save_document':
        void handleManualSave();
        break;
      case 'download_document':
        void exportDocumentByFormat(docStateRef.current, 'docx', sheetRef.current);
        break;
      case 'export_pdf':
        void exportDocumentByFormat(docStateRef.current, 'pdf', sheetRef.current);
        break;
      case 'print_document':
        window.print();
        break;
      case 'bold':
        editor.chain().focus().toggleBold().run();
        break;
      case 'italic':
        editor.chain().focus().toggleItalic().run();
        break;
      case 'underline':
        editor.chain().focus().toggleUnderline().run();
        break;
      case 'font_size':
        editor.chain().focus().setFontSize(`${action.sizePx}px`).run();
        break;
      case 'font_color':
        editor.chain().focus().setColor(action.color).run();
        break;
      case 'align':
        editor.chain().focus().setTextAlign(action.align).run();
        break;
      case 'undo':
        editor.chain().focus().undo().run();
        break;
      case 'redo':
        editor.chain().focus().redo().run();
        break;
      case 'copy':
        void handleClipboardOp('copy');
        break;
      case 'cut':
        void handleClipboardOp('cut');
        break;
      case 'paste':
        void handleClipboardOp('paste');
        break;
      case 'select_all':
        editor.chain().focus().selectAll().run();
        break;
      case 'delete_selection':
        editor.chain().focus().deleteSelection().run();
        break;
      case 'find_text':
        setShowFindBar(true);
        if (action.query) setFindQuery(action.query);
        break;
      case 'replace_text':
        setShowFindBar(true);
        break;
      case 'type_text':
        editor.chain().focus().insertContent(`${action.text} `).run();
        break;
      case 'insert_heading':
        editor
          .chain()
          .focus()
          .insertContent(`<h2>${action.text || 'New Heading'}</h2><p></p>`)
          .run();
        break;
      case 'insert_paragraph':
        editor.chain().focus().insertContent('<p></p>').run();
        break;
      case 'start_bullet_list':
        if (!editor.isActive('bulletList')) editor.chain().focus().toggleBulletList().run();
        break;
      case 'stop_bullet_list':
        if (editor.isActive('bulletList')) editor.chain().focus().toggleBulletList().run();
        break;
      case 'insert_table':
        editor.chain().focus().insertTable({ rows: action.rows, cols: action.cols, withHeaderRow: true }).run();
        break;
      case 'switch_tab':
        setActiveTab(action.tab);
        setReadMode(false);
        break;
      case 'open_settings':
        onOpenSettings();
        break;
    }
  };

  const selectedText = editor
    ? editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, ' ')
    : '';

  const borderStyleCss =
    docState.pageSettings.pageBorder === 'thin'
      ? '1px solid #94A3B8'
      : docState.pageSettings.pageBorder === 'double'
        ? '4px double #475569'
        : docState.pageSettings.pageBorder === 'accent'
          ? '2px solid #2563EB'
          : 'none';

  const ribbonButtonClass = (active = false) =>
    `inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      active
        ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200'
        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
    }`;

  return (
    <div className="flex flex-col h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden">
      <input
        ref={imageUploadRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageFileChange}
      />

      {/* TOP HEADER BAR */}
      <header className="flex items-center justify-between gap-2 px-3 sm:px-4 h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 iw-no-print">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            title="Back to Dashboard"
            aria-label="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="hidden md:block">
            <BrandLogo size="sm" onClick={onBackToDashboard} />
          </div>

          <input
            type="text"
            value={docState.title}
            onChange={(e) => updateDocMeta({ title: e.target.value })}
            aria-label="Document title"
            className="min-w-0 w-full max-w-xs rounded-md border border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-blue-600 bg-transparent px-2 py-1 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none truncate"
          />

          <span className="hidden sm:inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
            {saveStatus === 'saving' ? 'Saving…' : 'Saved'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <OfflineIndicator />
          <div className="hidden lg:block">
            <PWAInstallButton compact />
          </div>

          <button
            type="button"
            onClick={() => editor?.chain().focus().undo().run()}
            disabled={!editor?.can().undo()}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().redo().run()}
            disabled={!editor?.can().redo()}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => void handleManualSave()}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            title="Save Document (Ctrl+S)"
          >
            <Save className="w-3.5 h-3.5 text-blue-600" />
            <span>Save</span>
          </button>

          <button
            type="button"
            onClick={() => setShowVoiceModal((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              showVoiceModal
                ? 'bg-rose-600 text-white'
                : 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60'
            }`}
            title="Voice Commands (English, Hindi, Hinglish)"
          >
            <Mic className="w-4 h-4" />
            <span className="hidden md:inline">Voice</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAIPanel((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              showAIPanel
                ? 'bg-purple-600 text-white'
                : 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/60'
            }`}
            title="Optional AI Writing Assistant"
          >
            <Sparkles className="w-4 h-4" />
            <span className="hidden md:inline">AI</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowExportMenu((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export</span>
              <ChevronDown className="w-3 h-3" />
            </button>
            {showExportMenu && (
              <div className="absolute right-0 mt-1.5 w-48 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 z-40">
                {(
                  [
                    ['docx', 'Word Document (.docx)'],
                    ['pdf', 'PDF Document (.pdf)'],
                    ['txt', 'Plain Text (.txt)'],
                    ['html', 'Web Page (.html)'],
                    ['odt', 'OpenDocument (.odt)'],
                    ['iwdoc', 'Idrishis Archive (.iwdoc)'],
                  ] as const
                ).map(([fmt, label]) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => {
                      setShowExportMenu(false);
                      void exportDocumentByFormat(docStateRef.current, fmt, sheetRef.current);
                      notify(`Exported ${fmt.toUpperCase()}`);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {label}
                  </button>
                ))}
                <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                <button
                  type="button"
                  onClick={() => {
                    setShowExportMenu(false);
                    setShowPrintPreview(true);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Print / Print Preview
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, theme: settings.theme === 'dark' ? 'light' : 'dark' })}
            className="hidden sm:inline-flex p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Toggle Dark / Light Theme"
          >
            {settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* READ MODE BANNER */}
      {readMode && (
        <div className="flex items-center justify-between px-4 py-2 bg-blue-50 dark:bg-blue-950/60 border-b border-blue-200 dark:border-blue-800 text-xs iw-no-print">
          <span className="font-medium text-blue-900 dark:text-blue-200">Read Mode — Editing controls hidden</span>
          <button
            type="button"
            onClick={() => setReadMode(false)}
            className="px-3 py-1 rounded-md bg-blue-600 text-white font-semibold hover:bg-blue-700 cursor-pointer"
          >
            Return to Print Layout
          </button>
        </div>
      )}

      {/* RIBBON NAVIGATION & TOOLGROUPS */}
      {!readMode && (
        <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 iw-no-print">
          {/* Ribbon Tab Strip */}
          <div className="flex items-center justify-between px-3 sm:px-4 border-b border-slate-200/80 dark:border-slate-800 overflow-x-auto">
            <div className="flex items-center gap-1">
              {(
                [
                  ['file', 'File'],
                  ['home', 'Home'],
                  ['insert', 'Insert'],
                  ['layout', 'Layout'],
                  ['references', 'References'],
                  ['review', 'Review'],
                  ['view', 'View'],
                  ['help', 'Help'],
                ] as Array<[RibbonTabKey, string]>
              ).map(([tabKey, label]) => {
                const active = activeTab === tabKey;
                return (
                  <button
                    key={tabKey}
                    type="button"
                    onClick={() => {
                      setActiveTab(tabKey);
                      setMobileRibbonOpen(true);
                    }}
                    className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                        : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setMobileRibbonOpen((v) => !v)}
              className="sm:hidden px-2 py-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 whitespace-nowrap"
            >
              {mobileRibbonOpen ? 'Hide Tools' : 'Show Tools'}
            </button>
          </div>

          {/* Active Ribbon Content */}
          <div className={`${mobileRibbonOpen ? 'flex' : 'hidden sm:flex'} flex-wrap items-center gap-2 px-3 sm:px-4 py-2 overflow-x-auto`}>
            {activeTab === 'file' && (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={onCreateBlank} className={ribbonButtonClass()}>
                  <FilePlus2 className="w-4 h-4 text-blue-600" />
                  <span>New Blank</span>
                </button>
                <button type="button" onClick={onOpenTemplates} className={ribbonButtonClass()}>
                  <Layout className="w-4 h-4 text-purple-600" />
                  <span>Templates</span>
                </button>
                <button type="button" onClick={onOpenFilePicker} className={ribbonButtonClass()}>
                  <FolderOpen className="w-4 h-4 text-amber-600" />
                  <span>Open File</span>
                </button>
                <div className="h-5 w-px bg-slate-200 dark:bg-slate-700" />
                <button type="button" onClick={() => void handleManualSave()} className={ribbonButtonClass()}>
                  <Save className="w-4 h-4" />
                  <span>Save</span>
                </button>
                <button type="button" onClick={() => setSaveAsModalOpen(true)} className={ribbonButtonClass()}>
                  <Copy className="w-4 h-4" />
                  <span>Save As</span>
                </button>
                <div className="h-5 w-px bg-slate-200 dark:bg-slate-700" />
                <button
                  type="button"
                  onClick={() => void exportDocumentByFormat(docStateRef.current, 'docx', sheetRef.current)}
                  className={ribbonButtonClass()}
                >
                  <Download className="w-4 h-4 text-blue-600" />
                  <span>Download DOCX</span>
                </button>
                <button
                  type="button"
                  onClick={() => void exportDocumentByFormat(docStateRef.current, 'pdf', sheetRef.current)}
                  className={ribbonButtonClass()}
                >
                  <Download className="w-4 h-4 text-rose-600" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportDocumentByFormat(docStateRef.current, 'txt', sheetRef.current)}
                  className={ribbonButtonClass()}
                >
                  <span>TXT</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportDocumentByFormat(docStateRef.current, 'html', sheetRef.current)}
                  className={ribbonButtonClass()}
                >
                  <span>HTML</span>
                </button>
                <button
                  type="button"
                  onClick={() => void exportDocumentByFormat(docStateRef.current, 'odt', sheetRef.current)}
                  className={ribbonButtonClass()}
                >
                  <span>ODT</span>
                </button>
                <div className="h-5 w-px bg-slate-200 dark:bg-slate-700" />
                <button type="button" onClick={() => setShowPrintPreview(true)} className={ribbonButtonClass()}>
                  <Printer className="w-4 h-4" />
                  <span>Print Preview</span>
                </button>
              </div>
            )}

            {activeTab === 'home' && editor && (
              <div className="flex flex-wrap items-center gap-1.5">
                {/* Clipboard Group */}
                <button type="button" onClick={() => void handleClipboardOp('cut')} className={ribbonButtonClass()} title="Cut">
                  <Scissors className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => void handleClipboardOp('copy')} className={ribbonButtonClass()} title="Copy">
                  <Clipboard className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => void handleClipboardOp('paste')} className={ribbonButtonClass()} title="Paste">
                  <ClipboardPaste className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleFormatPainter}
                  className={ribbonButtonClass(formatPainter.active)}
                  title="Format Painter"
                >
                  <Paintbrush className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">Painter</span>
                </button>

                <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />

                {/* Font Family & Size */}
                <select
                  value={activeFontFamily}
                  onChange={(e) => editor.chain().focus().setFontFamily(e.target.value).run()}
                  className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs text-slate-800 dark:text-slate-100 max-w-[140px]"
                  aria-label="Font family"
                >
                  {FONT_FAMILIES.map((f) => (
                    <option key={f.value} value={f.value}>{f.label}</option>
                  ))}
                </select>

                <select
                  value={activeFontSize}
                  onChange={(e) => editor.chain().focus().setFontSize(e.target.value).run()}
                  className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1 text-xs text-slate-800 dark:text-slate-100 w-16 tabular-nums"
                  aria-label="Font size"
                >
                  {FONT_SIZES.map((sz) => (
                    <option key={sz} value={sz}>{parseInt(sz, 10)}</option>
                  ))}
                </select>

                <button type="button" onClick={() => stepFontSize(2)} className={ribbonButtonClass()} title="Increase Font Size">
                  <span className="font-bold text-xs">A+</span>
                </button>
                <button type="button" onClick={() => stepFontSize(-2)} className={ribbonButtonClass()} title="Decrease Font Size">
                  <span className="font-semibold text-[11px]">A-</span>
                </button>

                <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} className={ribbonButtonClass(editor.isActive('bold'))} title="Bold (Ctrl+B)">
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()} className={ribbonButtonClass(editor.isActive('italic'))} title="Italic (Ctrl+I)">
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => editor.chain().focus().toggleUnderline().run()} className={ribbonButtonClass(editor.isActive('underline'))} title="Underline (Ctrl+U)">
                  <UnderlineIcon className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => editor.chain().focus().toggleStrike().run()} className={ribbonButtonClass(editor.isActive('strike'))} title="Strikethrough">
                  <Strikethrough className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => editor.chain().focus().toggleSubscript().run()} className={ribbonButtonClass(editor.isActive('subscript'))} title="Subscript">
                  <SubscriptIcon className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => editor.chain().focus().toggleSuperscript().run()} className={ribbonButtonClass(editor.isActive('superscript'))} title="Superscript">
                  <SuperscriptIcon className="w-3.5 h-3.5" />
                </button>

                <label className="inline-flex items-center gap-1 px-1.5 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" title="Text Color">
                  <span className="text-xs font-bold underline decoration-2" style={{ textDecorationColor: (editor.getAttributes('textStyle').color as string) || '#2563EB' }}>A</span>
                  <input
                    type="color"
                    defaultValue="#0F172A"
                    onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
                    className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
                  />
                </label>

                <label className="inline-flex items-center gap-1 px-1.5 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" title="Highlight Color">
                  <Highlighter className="w-3.5 h-3.5 text-amber-500" />
                  <input
                    type="color"
                    defaultValue="#FEF08A"
                    onChange={(e) => editor.chain().focus().toggleHighlight({ color: e.target.value }).run()}
                    className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
                  className={ribbonButtonClass()}
                  title="Clear Formatting"
                >
                  <RemoveFormatting className="w-3.5 h-3.5" />
                </button>

                <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />

                {/* Paragraph Group */}
                <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()} className={ribbonButtonClass(editor.isActive('bulletList'))} title="Bullets">
                  <List className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={ribbonButtonClass(editor.isActive('orderedList'))} title="Numbering">
                  <ListOrdered className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().sinkListItem('listItem').run()}
                  disabled={!editor.can().sinkListItem('listItem')}
                  className={ribbonButtonClass()}
                  title="Multilevel Sub-list (Indent List)"
                >
                  <ListTree className="w-3.5 h-3.5" />
                </button>

                <button type="button" onClick={() => editor.chain().focus().setTextAlign('left').run()} className={ribbonButtonClass(editor.isActive({ textAlign: 'left' }))} title="Align Left">
                  <AlignLeft className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => editor.chain().focus().setTextAlign('center').run()} className={ribbonButtonClass(editor.isActive({ textAlign: 'center' }))} title="Center">
                  <AlignCenter className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => editor.chain().focus().setTextAlign('right').run()} className={ribbonButtonClass(editor.isActive({ textAlign: 'right' }))} title="Align Right">
                  <AlignRight className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => editor.chain().focus().setTextAlign('justify').run()} className={ribbonButtonClass(editor.isActive({ textAlign: 'justify' }))} title="Justify">
                  <AlignJustify className="w-3.5 h-3.5" />
                </button>

                <select
                  onChange={(e) => editor.chain().focus().setLineHeight(e.target.value).run()}
                  defaultValue="1.5"
                  className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1 text-xs text-slate-800 dark:text-slate-100"
                  title="Line Spacing"
                >
                  <option value="1.0">1.0× Line</option>
                  <option value="1.15">1.15× Line</option>
                  <option value="1.5">1.5× Line</option>
                  <option value="2.0">2.0× Line</option>
                </select>

                <select
                  onChange={(e) => {
                    const [mt, mb] = e.target.value.split('|');
                    editor.chain().focus().setParagraphSpacing(mt, mb).run();
                  }}
                  defaultValue="0px|8px"
                  className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1 text-xs text-slate-800 dark:text-slate-100"
                  title="Paragraph Spacing"
                >
                  <option value="0px|0px">Tight Para</option>
                  <option value="0px|8px">Normal Para</option>
                  <option value="8px|16px">Relaxed Para</option>
                </select>

                <button type="button" onClick={() => editor.chain().focus().setIndentLevel(-1).run()} className={ribbonButtonClass()} title="Decrease Indent">
                  <IndentDecrease className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => editor.chain().focus().setIndentLevel(1).run()} className={ribbonButtonClass()} title="Increase Indent">
                  <IndentIncrease className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const current = editor.getAttributes('paragraph').border;
                    editor.chain().focus().setParagraphBorder(current ? '' : '1px solid #94A3B8').run();
                  }}
                  className={ribbonButtonClass(Boolean(editor.getAttributes('paragraph').border))}
                  title="Paragraph Border"
                >
                  <Square className="w-3.5 h-3.5" />
                </button>

                <label className="inline-flex items-center gap-1 px-1.5 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" title="Paragraph Shading">
                  <span className="text-[11px] font-medium">Shade</span>
                  <input
                    type="color"
                    defaultValue="#EFF6FF"
                    onChange={(e) => editor.chain().focus().setParagraphShading(e.target.value).run()}
                    className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
                  />
                </label>

                <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-0.5" />

                {/* Styles Group */}
                <select
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'normal') {
                      editor.chain().focus().setParagraph().setParagraphStyleClass('').run();
                    } else if (val === 'title') {
                      editor.chain().focus().setParagraph().setParagraphStyleClass('iw-doc-title').run();
                    } else if (val === 'subtitle') {
                      editor.chain().focus().setParagraph().setParagraphStyleClass('iw-doc-subtitle').run();
                    } else if (val === 'h1') {
                      editor.chain().focus().toggleHeading({ level: 1 }).run();
                    } else if (val === 'h2') {
                      editor.chain().focus().toggleHeading({ level: 2 }).run();
                    } else if (val === 'h3') {
                      editor.chain().focus().toggleHeading({ level: 3 }).run();
                    } else if (val.startsWith('custom:')) {
                      const styleObj = docState.customStyles?.find((s) => s.id === val.replace('custom:', ''));
                      if (styleObj) {
                        const c = editor.chain().focus().setFontFamily(styleObj.fontFamily).setFontSize(styleObj.fontSize).setColor(styleObj.color);
                        if (styleObj.bold) c.setBold(); else c.unsetBold();
                        if (styleObj.italic) c.setItalic(); else c.unsetItalic();
                        c.run();
                      }
                    }
                  }}
                  className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-medium text-slate-800 dark:text-slate-100"
                  aria-label="Text styles"
                >
                  <option value="normal">Normal</option>
                  <option value="title">Title</option>
                  <option value="subtitle">Subtitle</option>
                  <option value="h1">Heading 1</option>
                  <option value="h2">Heading 2</option>
                  <option value="h3">Heading 3</option>
                  {docState.customStyles?.map((cs) => (
                    <option key={cs.id} value={`custom:${cs.id}`}>{cs.name}</option>
                  ))}
                </select>
                <button type="button" onClick={() => setCustomStyleModalOpen(true)} className={ribbonButtonClass()} title="Create Custom Style">
                  <span>+ Style</span>
                </button>
              </div>
            )}

            {activeTab === 'insert' && editor && (
              <div className="flex flex-wrap items-center gap-1.5 relative">
                <button
                  type="button"
                  onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
                  className={ribbonButtonClass()}
                >
                  <TableIcon className="w-3.5 h-3.5 text-blue-600" />
                  <span>Table (3×3)</span>
                </button>

                {editor.isActive('table') && (
                  <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800">
                    <button type="button" onClick={() => editor.chain().focus().addRowAfter().run()} className="text-[11px] font-medium px-1.5 py-0.5 hover:bg-blue-100 dark:hover:bg-blue-900 rounded">+Row</button>
                    <button type="button" onClick={() => editor.chain().focus().addColumnAfter().run()} className="text-[11px] font-medium px-1.5 py-0.5 hover:bg-blue-100 dark:hover:bg-blue-900 rounded">+Col</button>
                    <button type="button" onClick={() => editor.chain().focus().deleteRow().run()} className="text-[11px] font-medium px-1.5 py-0.5 hover:bg-rose-100 dark:hover:bg-rose-900 rounded text-rose-600">-Row</button>
                    <button type="button" onClick={() => editor.chain().focus().deleteColumn().run()} className="text-[11px] font-medium px-1.5 py-0.5 hover:bg-rose-100 dark:hover:bg-rose-900 rounded text-rose-600">-Col</button>
                    <button type="button" onClick={() => editor.chain().focus().deleteTable().run()} className="text-[11px] font-medium px-1.5 py-0.5 hover:bg-rose-100 dark:hover:bg-rose-900 rounded text-rose-600">Del Table</button>
                  </div>
                )}

                <button type="button" onClick={() => imageUploadRef.current?.click()} className={ribbonButtonClass()}>
                  <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Pictures</span>
                </button>

                {editor.isActive('image') && (
                  <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800">
                    {(['25%', '50%', '75%', '100%'] as const).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => editor.chain().focus().updateAttributes('image', { width: w }).run()}
                        className="text-[11px] font-semibold px-1.5 py-0.5 hover:bg-emerald-100 dark:hover:bg-emerald-900 rounded"
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                )}

                <div className="relative">
                  <button type="button" onClick={() => setShowShapePicker((v) => !v)} className={ribbonButtonClass(showShapePicker)}>
                    <Shapes className="w-3.5 h-3.5 text-purple-600" />
                    <span>Shapes</span>
                  </button>
                  {showShapePicker && (
                    <div className="absolute left-0 top-full mt-1 w-52 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-2 z-40 space-y-1">
                      {(
                        [
                          ['rectangle', 'Rectangle Box', '#2563EB'],
                          ['rounded', 'Rounded Callout', '#6D28D9'],
                          ['circle', 'Circle Badge', '#0F766E'],
                          ['arrow', 'Process Arrow', '#2563EB'],
                          ['banner', 'Section Banner', '#1D4ED8'],
                        ] as const
                      ).map(([shape, label, fill]) => (
                        <button
                          key={shape}
                          type="button"
                          onClick={() => {
                            const customLabel = window.prompt('Shape label text:', label) || label;
                            editor.chain().focus().insertShape(shape, fill, customLabel).run();
                            setShowShapePicker(false);
                          }}
                          className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const prev = (editor.getAttributes('link').href as string) || 'https://';
                    setLinkUrlInput(prev);
                    setLinkModalOpen(true);
                  }}
                  className={ribbonButtonClass(editor.isActive('link'))}
                >
                  <Link2 className="w-3.5 h-3.5 text-blue-600" />
                  <span>Hyperlink</span>
                </button>

                <button
                  type="button"
                  onClick={() => updatePageSettings({ showPageNumbers: !docState.pageSettings.showPageNumbers })}
                  className={ribbonButtonClass(docState.pageSettings.showPageNumbers)}
                >
                  <Hash className="w-3.5 h-3.5" />
                  <span>Page Numbers</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const val = window.prompt('Header text (leave empty to clear):', docState.pageSettings.headerText);
                    if (val !== null) updatePageSettings({ headerText: val });
                  }}
                  className={ribbonButtonClass(Boolean(docState.pageSettings.headerText))}
                >
                  <span>Header</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const val = window.prompt('Footer text (leave empty to clear):', docState.pageSettings.footerText);
                    if (val !== null) updatePageSettings({ footerText: val });
                  }}
                  className={ribbonButtonClass(Boolean(docState.pageSettings.footerText))}
                >
                  <span>Footer</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const nowStr = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
                    editor.chain().focus().insertContent(nowStr).run();
                  }}
                  className={ribbonButtonClass()}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Date &amp; Time</span>
                </button>

                <div className="relative">
                  <button type="button" onClick={() => setShowSymbolPicker((v) => !v)} className={ribbonButtonClass(showSymbolPicker)}>
                    <span>Ω Symbols</span>
                  </button>
                  {showSymbolPicker && (
                    <div className="absolute left-0 top-full mt-1 w-64 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-2.5 z-40 grid grid-cols-6 gap-1">
                      {SYMBOLS.map((sym) => (
                        <button
                          key={sym}
                          type="button"
                          onClick={() => {
                            editor.chain().focus().insertContent(sym).run();
                            setShowSymbolPicker(false);
                          }}
                          className="h-8 rounded-md border border-slate-200 dark:border-slate-700 text-sm font-medium hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
                        >
                          {sym}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button type="button" onClick={() => editor.chain().focus().insertTextBox().run()} className={ribbonButtonClass()}>
                  <Type className="w-3.5 h-3.5" />
                  <span>Text Box</span>
                </button>

                <button type="button" onClick={() => editor.chain().focus().insertPageBreak().run()} className={ribbonButtonClass()}>
                  <SeparatorHorizontal className="w-3.5 h-3.5" />
                  <span>Page Break</span>
                </button>
              </div>
            )}

            {activeTab === 'layout' && editor && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-500">Size:</span>
                  <select
                    value={docState.pageSettings.pageSize}
                    onChange={(e) => updatePageSettings({ pageSize: e.target.value as PageSizeKey })}
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs"
                  >
                    {Object.entries(PAGE_DIMENSIONS_MM).map(([key, info]) => (
                      <option key={key} value={key}>{info.label}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => updatePageSettings({ orientation: 'portrait' })}
                    className={ribbonButtonClass(docState.pageSettings.orientation === 'portrait')}
                  >
                    Portrait
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePageSettings({ orientation: 'landscape' })}
                    className={ribbonButtonClass(docState.pageSettings.orientation === 'landscape')}
                  >
                    Landscape
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-500">Margins:</span>
                  <select
                    value={docState.pageSettings.margins}
                    onChange={(e) => updatePageSettings({ margins: e.target.value as PageMarginsPreset })}
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs"
                  >
                    {Object.entries(MARGIN_PRESETS_PX).map(([key, info]) => (
                      <option key={key} value={key}>{info.label} ({info.mmLabel})</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <Columns className="w-3.5 h-3.5 text-slate-500" />
                  <select
                    value={docState.pageSettings.columns}
                    onChange={(e) => updatePageSettings({ columns: Number(e.target.value) as 1 | 2 | 3 })}
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs"
                  >
                    <option value={1}>1 Column</option>
                    <option value={2}>2 Columns</option>
                    <option value={3}>3 Columns</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-500">Border:</span>
                  <select
                    value={docState.pageSettings.pageBorder}
                    onChange={(e) => updatePageSettings({ pageBorder: e.target.value as PageBorderStyle })}
                    className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs"
                  >
                    <option value="none">No Border</option>
                    <option value="thin">Thin Rule</option>
                    <option value="double">Double Frame</option>
                    <option value="accent">Accent Blue</option>
                  </select>
                </div>

                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => editor.chain().focus().setIndentLevel(-1).run()} className={ribbonButtonClass()} title="Outdent Paragraph">
                    <IndentDecrease className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => editor.chain().focus().setIndentLevel(1).run()} className={ribbonButtonClass()} title="Indent Paragraph">
                    <IndentIncrease className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-500">Page Color:</span>
                  {PAGE_BACKGROUNDS.map((bg) => (
                    <button
                      key={bg.hex}
                      type="button"
                      onClick={() => updatePageSettings({ pageBackground: bg.hex })}
                      title={bg.label}
                      className={`w-5 h-5 rounded-full border cursor-pointer ${
                        docState.pageSettings.pageBackground === bg.hex
                          ? 'ring-2 ring-blue-600 border-white'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: bg.hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'references' && (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={handleInsertToc} className={ribbonButtonClass()}>
                  <ListTree className="w-3.5 h-3.5 text-blue-600" />
                  <span>Table of Contents</span>
                </button>
                <button type="button" onClick={handleAddFootnote} className={ribbonButtonClass()}>
                  <FileText className="w-3.5 h-3.5" />
                  <span>Insert Footnote ({docState.references.footnotes.length})</span>
                </button>
                <button type="button" onClick={handleAddEndnote} className={ribbonButtonClass()}>
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Insert Endnote ({docState.references.endnotes.length})</span>
                </button>
                <button type="button" onClick={() => setCitationModalOpen(true)} className={ribbonButtonClass()}>
                  <span>+ Insert Citation ({docState.references.citations.length})</span>
                </button>
                <button type="button" onClick={handleInsertBibliography} className={ribbonButtonClass()}>
                  <span>Insert Bibliography</span>
                </button>
                <select
                  value={docState.pageSettings.pageNumberPosition}
                  onChange={(e) => updatePageSettings({ pageNumberPosition: e.target.value as PageNumberPosition, showPageNumbers: true })}
                  className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs"
                >
                  <option value="bottom-center">Page # Bottom Center</option>
                  <option value="bottom-right">Page # Bottom Right</option>
                  <option value="top-right">Page # Top Right</option>
                </select>
              </div>
            )}

            {activeTab === 'review' && editor && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, spellCheck: !settings.spellCheck })}
                  className={ribbonButtonClass(settings.spellCheck)}
                >
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Spell Check: {settings.spellCheck ? 'On' : 'Off'}</span>
                </button>

                <div className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-medium tabular-nums">
                  {wordCount} words · {charCount} chars
                </div>

                <button type="button" onClick={handleAddComment} className={ribbonButtonClass()}>
                  <MessageSquarePlus className="w-3.5 h-3.5 text-amber-600" />
                  <span>New Comment</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowCommentsSidebar((v) => !v)}
                  className={ribbonButtonClass(showCommentsSidebar)}
                >
                  <span>Comments ({docState.comments.length})</span>
                </button>

                <button type="button" onClick={() => setShowFindBar((v) => !v)} className={ribbonButtonClass(showFindBar)}>
                  <Search className="w-3.5 h-3.5" />
                  <span>Find &amp; Replace</span>
                </button>

                <div className="h-5 w-px bg-slate-200 dark:bg-slate-700" />

                <button
                  type="button"
                  onClick={() => setTrackChangesOn((v) => !v)}
                  className={ribbonButtonClass(trackChangesOn)}
                >
                  <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Track Changes: {trackChangesOn ? 'Recording' : 'Off'}</span>
                </button>

                {trackChangesOn && (
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().setMark('trackDelete').run()}
                    className={ribbonButtonClass()}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                    <span>Mark Deletion</span>
                  </button>
                )}

                <button type="button" onClick={handleAcceptAllTrackChanges} className={ribbonButtonClass()}>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Accept All</span>
                </button>
                <button type="button" onClick={handleRejectAllTrackChanges} className={ribbonButtonClass()}>
                  <span className="text-rose-700 dark:text-rose-400 font-semibold">Reject All</span>
                </button>
              </div>
            )}

            {activeTab === 'view' && (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setReadMode(false)} className={ribbonButtonClass(!readMode)}>
                  <FileText className="w-3.5 h-3.5" />
                  <span>Print Layout</span>
                </button>
                <button type="button" onClick={() => setReadMode(true)} className={ribbonButtonClass(readMode)}>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Read Mode</span>
                </button>
                <div className="h-5 w-px bg-slate-200 dark:bg-slate-700" />
                <button type="button" onClick={() => setZoom((z) => Math.max(50, z - 10))} className={ribbonButtonClass()} title="Zoom Out">
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <select
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs tabular-nums"
                >
                  {[50, 75, 90, 100, 110, 125, 150].map((z) => (
                    <option key={z} value={z}>{z}%</option>
                  ))}
                </select>
                <button type="button" onClick={() => setZoom((z) => Math.min(150, z + 10))} className={ribbonButtonClass()} title="Zoom In">
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <div className="h-5 w-px bg-slate-200 dark:bg-slate-700" />
                <button type="button" onClick={() => setShowRuler((v) => !v)} className={ribbonButtonClass(showRuler)}>
                  <Ruler className="w-3.5 h-3.5" />
                  <span>Ruler</span>
                </button>
                <button type="button" onClick={() => setShowNavPane((v) => !v)} className={ribbonButtonClass(showNavPane)}>
                  <PanelLeft className="w-3.5 h-3.5" />
                  <span>Navigation Pane</span>
                </button>
                <button type="button" onClick={() => void handleToggleFullscreen()} className={ribbonButtonClass(isFullscreen)}>
                  {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  <span>Full Screen</span>
                </button>
              </div>
            )}

            {activeTab === 'help' && (
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300 py-1">
                <span><strong>Shortcuts:</strong> Ctrl+B Bold · Ctrl+I Italic · Ctrl+U Underline · Ctrl+S Save · Ctrl+F Find · Ctrl+P Print</span>
                <span aria-hidden="true">|</span>
                <button
                  type="button"
                  onClick={() => setShowVoiceModal(true)}
                  className="text-blue-600 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
                >
                  Open Voice Command Guide (EN / HI / Hinglish)
                </button>
                <span aria-hidden="true">|</span>
                <span><strong>Formats:</strong> DOCX, PDF, TXT, HTML, ODT supported offline. Legacy binary .doc files should be saved as .docx first.</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* FIND AND REPLACE BAR */}
      {showFindBar && (
        <div className="flex flex-wrap items-center gap-2 px-4 py-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs iw-no-print">
          <div className="flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-slate-500" />
            <input
              type="text"
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              placeholder="Find text…"
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs"
            />
            <button type="button" onClick={handleFindNext} className="px-2.5 py-1 rounded-md bg-blue-600 text-white font-medium hover:bg-blue-700 cursor-pointer">
              Find Next
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <Replace className="w-3.5 h-3.5 text-slate-500" />
            <input
              type="text"
              value={replaceQuery}
              onChange={(e) => setReplaceQuery(e.target.value)}
              placeholder="Replace with…"
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs"
            />
            <button type="button" onClick={handleReplaceCurrent} className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
              Replace
            </button>
            <button type="button" onClick={handleReplaceAll} className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
              Replace All
            </button>
          </div>
          {findMatchesInfo && <span className="text-slate-500 dark:text-slate-400 tabular-nums">{findMatchesInfo}</span>}
          <button type="button" onClick={() => setShowFindBar(false)} className="ml-auto p-1 text-slate-500 hover:text-slate-900 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* MAIN WORKSPACE BODY */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* LEFT NAVIGATION PANE */}
        {showNavPane && !readMode && (
          <aside className="hidden lg:flex flex-col w-60 border-r border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 shrink-0 iw-no-print">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-900 dark:text-white">Navigation Outline</span>
              <button type="button" onClick={() => setShowNavPane(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {headings.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 px-1 py-2">
                  Add Heading 1, 2, or 3 styles to build an interactive document outline.
                </p>
              ) : (
                headings.map((h) => (
                  <button
                    key={`${h.index}-${h.text}`}
                    type="button"
                    onClick={() => {
                      const sheet = sheetRef.current;
                      if (!sheet) return;
                      const domHeadings = sheet.querySelectorAll('h1, h2, h3');
                      domHeadings[h.index]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="w-full text-left px-2 py-1.5 rounded-md text-xs text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-700 dark:hover:text-blue-300 truncate cursor-pointer"
                    style={{ paddingLeft: `${(h.level - 1) * 12 + 8}px` }}
                  >
                    {h.text}
                  </button>
                ))
              )}
            </div>
            <div className="p-3 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 space-y-1 tabular-nums">
              <div>Size: {docState.pageSettings.pageSize} ({docState.pageSettings.orientation})</div>
              <div>Estimated Pages: {estimatedPages}</div>
            </div>
          </aside>
        )}

        {/* CENTRAL PAGE CANVAS */}
        <main className="flex-1 overflow-auto p-3 sm:p-6 md:p-8 flex flex-col items-center iw-print-canvas-wrapper">
          {/* Optional Horizontal Ruler */}
          {showRuler && !readMode && (
            <div
              className="hidden sm:flex items-end justify-between h-6 mb-2 px-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded text-[10px] text-slate-400 select-none shrink-0 iw-no-print tabular-nums"
              style={{ width: `${Math.round((sheetWidthPx * zoom) / 100)}px`, maxWidth: '100%' }}
            >
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="flex flex-col items-center">
                  <span>{idx}</span>
                  <span className="w-px h-1.5 bg-slate-300 dark:bg-slate-700" />
                </div>
              ))}
            </div>
          )}

          {/* PAGE SHEET */}
          <div
            ref={sheetRef}
            className="iw-document-sheet relative bg-white text-slate-900 shadow-lg rounded-xs transition-transform origin-top"
            style={{
              width: `${sheetWidthPx}px`,
              maxWidth: '100%',
              minHeight: `${sheetMinHeightPx}px`,
              backgroundColor: docState.pageSettings.pageBackground || '#FFFFFF',
              transform: zoom !== 100 ? `scale(${zoom / 100})` : undefined,
              marginBottom: zoom > 100 ? `${((zoom - 100) / 100) * sheetMinHeightPx}px` : '24px',
              paddingTop: `${marginPx.top}px`,
              paddingRight: `${marginPx.right}px`,
              paddingBottom: `${marginPx.bottom}px`,
              paddingLeft: `${marginPx.left}px`,
              border: borderStyleCss,
            }}
          >
            {/* Header Zone */}
            {(docState.pageSettings.headerText ||
              (docState.pageSettings.showPageNumbers && docState.pageSettings.pageNumberPosition === 'top-right')) && (
              <div className="flex items-center justify-between text-xs text-slate-500 pb-4 mb-4 border-b border-slate-100 select-none">
                <span>{docState.pageSettings.headerText}</span>
                {docState.pageSettings.showPageNumbers && docState.pageSettings.pageNumberPosition === 'top-right' && (
                  <span className="tabular-nums">Page 1 of {estimatedPages}</span>
                )}
              </div>
            )}

            {/* Editable Rich Text Canvas */}
            <div
              className={
                docState.pageSettings.columns === 2
                  ? 'iw-columns-2'
                  : docState.pageSettings.columns === 3
                    ? 'iw-columns-3'
                    : ''
              }
            >
              <EditorContent editor={editor} />
            </div>

            {/* Footnotes & Endnotes Block */}
            {(docState.references.footnotes.length > 0 || docState.references.endnotes.length > 0) && (
              <div className="mt-10 pt-4 border-t border-slate-300 text-xs text-slate-700 space-y-1.5">
                {docState.references.footnotes.map((fn) => (
                  <div key={fn.id}>
                    <strong>[{fn.number}]</strong> {fn.text}
                  </div>
                ))}
                {docState.references.endnotes.map((en) => (
                  <div key={en.id}>
                    <strong>({en.number})</strong> {en.text}
                  </div>
                ))}
              </div>
            )}

            {/* Footer & Page Numbers */}
            {(docState.pageSettings.footerText ||
              (docState.pageSettings.showPageNumbers && docState.pageSettings.pageNumberPosition !== 'top-right')) && (
              <div
                className={`mt-10 pt-3 border-t border-slate-100 flex items-center text-xs text-slate-500 select-none ${
                  docState.pageSettings.pageNumberPosition === 'bottom-center' && !docState.pageSettings.footerText
                    ? 'justify-center'
                    : 'justify-between'
                }`}
              >
                <span>{docState.pageSettings.footerText}</span>
                {docState.pageSettings.showPageNumbers && docState.pageSettings.pageNumberPosition !== 'top-right' && (
                  <span className="tabular-nums">Page 1 of {estimatedPages}</span>
                )}
              </div>
            )}
          </div>
        </main>

        {/* COMMENTS SIDEBAR */}
        {showCommentsSidebar && (
          <aside className="w-72 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col shrink-0 iw-no-print">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <span className="text-xs font-bold">Comments ({docState.comments.length})</span>
              <button type="button" onClick={() => setShowCommentsSidebar(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {docState.comments.length === 0 ? (
                <p className="text-xs text-slate-500">Select text and click New Comment in the Review tab to add review notes.</p>
              ) : (
                docState.comments.map((c) => (
                  <div key={c.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{c.author}</span>
                      <span className="tabular-nums">{new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="text-[11px] italic text-amber-700 dark:text-amber-300 truncate">“{c.quote}”</p>
                    <p className={`text-xs ${c.resolved ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'}`}>{c.text}</p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateDocMeta({
                            comments: docState.comments.map((item) =>
                              item.id === c.id ? { ...item, resolved: !item.resolved } : item,
                            ),
                          })
                        }
                        className="text-[11px] font-medium text-blue-600 hover:underline cursor-pointer"
                      >
                        {c.resolved ? 'Reopen' : 'Resolve'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateDocMeta({
                            comments: docState.comments.filter((item) => item.id !== c.id),
                          })
                        }
                        className="text-[11px] font-medium text-rose-600 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>
        )}

        {/* AI ASSISTANT PANEL */}
        <AIAssistantPanel
          open={showAIPanel}
          onClose={() => setShowAIPanel(false)}
          selectedText={selectedText}
          fullText={editor?.getText() ?? ''}
          onInsertHtml={(html, replaceSelection) => {
            if (!editor) return;
            if (!replaceSelection && !editor.state.selection.empty) {
              const endPos = editor.state.selection.to;
              editor.chain().focus().setTextSelection(endPos).insertContent(`<p></p>${html}`).run();
            } else {
              editor.chain().focus().insertContent(html).run();
            }
            notify('AI content inserted');
          }}
        />
      </div>

      {/* BOTTOM STATUS BAR */}
      <footer className="flex items-center justify-between px-4 h-8 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 shrink-0 iw-no-print tabular-nums">
        <div className="flex items-center gap-3">
          <span>Page 1 of {estimatedPages}</span>
          <span aria-hidden="true">·</span>
          <span>{wordCount} words</span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">{charCount} characters</span>
          <span className="hidden md:inline" aria-hidden="true">·</span>
          <span className="hidden md:inline">{docState.pageSettings.pageSize} {docState.pageSettings.orientation}</span>
        </div>

        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setReadMode((v) => !v)} className="hover:text-blue-600 cursor-pointer">
            {readMode ? 'Print Layout' : 'Read Mode'}
          </button>
          <span aria-hidden="true">·</span>
          <span>{zoom}%</span>
        </div>
      </footer>

      {/* TOAST FEEDBACK */}
      {toastMessage && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium shadow-lg iw-no-print">
          {toastMessage}
        </div>
      )}

      {/* VOICE COMMAND OVERLAY */}
      <VoiceAssistantModal
        open={showVoiceModal}
        onClose={() => setShowVoiceModal(false)}
        language={settings.voiceLanguage}
        onChangeLanguage={(lang) => onUpdateSettings({ ...settings, voiceLanguage: lang })}
        voiceFeedbackEnabled={settings.voiceFeedback}
        onExecuteAction={handleVoiceAction}
      />

      {/* HYPERLINK MODAL */}
      {linkModalOpen && editor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 iw-no-print">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-bold">Insert Hyperlink</h3>
            <input
              type="url"
              value={linkUrlInput}
              onChange={(e) => setLinkUrlInput(e.target.value)}
              placeholder="https://example.com"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            />
            <div className="flex justify-end gap-2">
              {editor.isActive('link') && (
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().unsetLink().run();
                    setLinkModalOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  Remove Link
                </button>
              )}
              <button type="button" onClick={() => setLinkModalOpen(false)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const trimmed = linkUrlInput.trim();
                  if (/^https?:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed)) {
                    editor.chain().focus().setLink({ href: trimmed }).run();
                    setLinkModalOpen(false);
                  } else {
                    notify('URL must start with https://, http://, or mailto:');
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CITATION MODAL */}
      {citationModalOpen && editor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 iw-no-print">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!citationForm.author.trim() || !citationForm.title.trim()) return;
              const newItem = { id: crypto.randomUUID(), ...citationForm };
              updateDocMeta({
                references: {
                  ...docState.references,
                  citations: [...docState.references.citations, newItem],
                },
              });
              editor.chain().focus().insertContent(` (${citationForm.author}, ${citationForm.year})`).run();
              setCitationForm({ author: '', title: '', year: '2026', publisher: '', style: citationForm.style });
              setCitationModalOpen(false);
              notify('Citation added');
            }}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl space-y-3"
          >
            <h3 className="text-sm font-bold">Add Academic Citation</h3>
            <input
              required
              placeholder="Author (e.g. Sharma, A.)"
              value={citationForm.author}
              onChange={(e) => setCitationForm({ ...citationForm, author: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            />
            <input
              required
              placeholder="Source Title"
              value={citationForm.title}
              onChange={(e) => setCitationForm({ ...citationForm, title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="Year"
                value={citationForm.year}
                onChange={(e) => setCitationForm({ ...citationForm, year: e.target.value })}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
              />
              <select
                value={citationForm.style}
                onChange={(e) => setCitationForm({ ...citationForm, style: e.target.value as 'APA' | 'MLA' | 'IEEE' })}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="APA">APA</option>
                <option value="MLA">MLA</option>
                <option value="IEEE">IEEE</option>
              </select>
            </div>
            <input
              placeholder="Publisher / Journal (optional)"
              value={citationForm.publisher}
              onChange={(e) => setCitationForm({ ...citationForm, publisher: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setCitationModalOpen(false)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer">
                Insert Citation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CUSTOM STYLE MODAL */}
      {customStyleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 iw-no-print">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const newStyle: CustomTextStyle = {
                id: crypto.randomUUID(),
                ...customStyleForm,
              };
              updateDocMeta({
                customStyles: [...(docState.customStyles ?? []), newStyle],
              });
              setCustomStyleModalOpen(false);
              notify(`Created style "${newStyle.name}"`);
            }}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl space-y-3"
          >
            <h3 className="text-sm font-bold">Create Custom Text Style</h3>
            <input
              required
              placeholder="Style Name"
              value={customStyleForm.name}
              onChange={(e) => setCustomStyleForm({ ...customStyleForm, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={customStyleForm.fontSize}
                onChange={(e) => setCustomStyleForm({ ...customStyleForm, fontSize: e.target.value })}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-2 text-xs"
              >
                {FONT_SIZES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input
                type="color"
                value={customStyleForm.color}
                onChange={(e) => setCustomStyleForm({ ...customStyleForm, color: e.target.value })}
                className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1"
              />
            </div>
            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={customStyleForm.bold} onChange={(e) => setCustomStyleForm({ ...customStyleForm, bold: e.target.checked })} />
                Bold
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={customStyleForm.italic} onChange={(e) => setCustomStyleForm({ ...customStyleForm, italic: e.target.checked })} />
                Italic
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setCustomStyleModalOpen(false)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer">
                Save Style
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SAVE AS MODAL */}
      {saveAsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 iw-no-print">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-bold">Save Document As</h3>
            <input
              type="text"
              value={saveAsTitle}
              onChange={(e) => setSaveAsTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSaveAsModalOpen(false)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const copy: WordDocument = {
                    ...docStateRef.current,
                    id: crypto.randomUUID(),
                    title: saveAsTitle.trim() || 'Untitled Copy',
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                  };
                  const saved = await onSaveDocument(copy);
                  setDocState(saved);
                  setSaveAsModalOpen(false);
                  notify(`Saved copy "${saved.title}"`);
                }}
                className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
              >
                Save Copy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINT PREVIEW MODAL */}
      {showPrintPreview && (
        <div className="fixed inset-0 z-50 flex flex-col bg-slate-900/85 backdrop-blur-xs iw-no-print">
          <div className="flex items-center justify-between px-6 py-3 bg-slate-950 text-white border-b border-slate-800">
            <div>
              <h3 className="text-sm font-bold">Print Preview — {docState.title}</h3>
              <p className="text-[11px] text-slate-400">
                {docState.pageSettings.pageSize} · {docState.pageSettings.orientation} · Margins: {docState.pageSettings.margins}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void exportDocumentByFormat(docStateRef.current, 'pdf', sheetRef.current)}
                className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-medium hover:bg-slate-800 cursor-pointer"
              >
                Download PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPrintPreview(false);
                  setTimeout(() => window.print(), 150);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 text-xs font-semibold hover:bg-blue-700 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Now</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPrintPreview(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto p-8 flex justify-center">
            <div
              className="bg-white text-slate-900 shadow-2xl"
              style={{
                width: `${sheetWidthPx}px`,
                minHeight: `${sheetMinHeightPx}px`,
                paddingTop: `${marginPx.top}px`,
                paddingRight: `${marginPx.right}px`,
                paddingBottom: `${marginPx.bottom}px`,
                paddingLeft: `${marginPx.left}px`,
                backgroundColor: docState.pageSettings.pageBackground || '#FFFFFF',
                border: borderStyleCss,
              }}
            >
              {docState.pageSettings.headerText && (
                <div className="text-xs text-slate-500 pb-3 mb-4 border-b border-slate-100">
                  {docState.pageSettings.headerText}
                </div>
              )}
              <div
                className="iw-prosemirror"
                dangerouslySetInnerHTML={{ __html: sanitizeDocumentHtml(docState.content) }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
