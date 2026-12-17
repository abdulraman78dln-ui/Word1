import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  DEFAULT_PAGE_SETTINGS,
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  type AppSettings,
  type RecoveryDraft,
  type UserProfile,
  type WordDocument,
} from '../types/document';

interface IdrishisWordDB extends DBSchema {
  documents: {
    key: string;
    value: WordDocument;
    indexes: {
      'by-updated': number;
    };
  };
  drafts: {
    key: string;
    value: RecoveryDraft;
  };
  meta: {
    key: string;
    value: {
      key: string;
      value: unknown;
    };
  };
}

const DB_NAME = 'idrishis-word-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<IdrishisWordDB>> | null = null;

function getDB(): Promise<IDBPDatabase<IdrishisWordDB>> {
  if (!dbPromise) {
    dbPromise = openDB<IdrishisWordDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('documents')) {
          const docStore = db.createObjectStore('documents', { keyPath: 'id' });
          docStore.createIndex('by-updated', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('drafts')) {
          db.createObjectStore('drafts', { keyPath: 'docId' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export function extractPlainText(html: string): string {
  if (typeof DOMParser === 'undefined') {
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
}

export function countWordsAndChars(html: string): { wordCount: number; charCount: number } {
  const plain = extractPlainText(html);
  const words = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
  return { wordCount: words, charCount: plain.length };
}

export function createBlankDocument(title = 'Untitled Document', content = '<p></p>', overrides?: Partial<WordDocument>): WordDocument {
  const now = Date.now();
  const counts = countWordsAndChars(content);
  return {
    id: crypto.randomUUID(),
    title,
    content,
    plainTextPreview: extractPlainText(content).slice(0, 220),
    fileType: 'iwdoc',
    starred: false,
    shared: false,
    trashed: false,
    createdAt: now,
    updatedAt: now,
    wordCount: counts.wordCount,
    charCount: counts.charCount,
    pageSettings: { ...DEFAULT_PAGE_SETTINGS },
    references: {
      footnotes: [],
      endnotes: [],
      citations: [],
    },
    comments: [],
    ...overrides,
  };
}

export async function getAllDocuments(): Promise<WordDocument[]> {
  const db = await getDB();
  const all = await db.getAll('documents');
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getDocument(id: string): Promise<WordDocument | undefined> {
  const db = await getDB();
  return db.get('documents', id);
}

export async function saveDocument(doc: WordDocument): Promise<WordDocument> {
  const db = await getDB();
  const counts = countWordsAndChars(doc.content);
  const updated: WordDocument = {
    ...doc,
    plainTextPreview: extractPlainText(doc.content).slice(0, 220),
    wordCount: counts.wordCount,
    charCount: counts.charCount,
    updatedAt: Date.now(),
  };
  await db.put('documents', updated);
  return updated;
}

export async function deleteDocumentPermanently(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('documents', id);
  await db.delete('drafts', id);
}

export async function emptyTrashDocuments(): Promise<void> {
  const db = await getDB();
  const all = await db.getAll('documents');
  const trashed = all.filter((d) => d.trashed);
  const tx = db.transaction(['documents', 'drafts'], 'readwrite');
  for (const d of trashed) {
    await tx.objectStore('documents').delete(d.id);
    await tx.objectStore('drafts').delete(d.id);
  }
  await tx.done;
}

export async function saveRecoveryDraft(draft: RecoveryDraft): Promise<void> {
  const db = await getDB();
  await db.put('drafts', draft);
}

export async function getRecoveryDraft(docId: string): Promise<RecoveryDraft | undefined> {
  const db = await getDB();
  return db.get('drafts', docId);
}

export async function clearRecoveryDraft(docId: string): Promise<void> {
  const db = await getDB();
  await db.delete('drafts', docId);
}

export async function getAllRecoveryDrafts(): Promise<RecoveryDraft[]> {
  const db = await getDB();
  return db.getAll('drafts');
}

export async function loadAppSettings(): Promise<AppSettings> {
  const db = await getDB();
  const row = await db.get('meta', 'app_settings');
  if (row && typeof row.value === 'object' && row.value !== null) {
    return { ...DEFAULT_SETTINGS, ...(row.value as Partial<AppSettings>) };
  }
  return DEFAULT_SETTINGS;
}

export async function saveAppSettings(settings: AppSettings): Promise<void> {
  const db = await getDB();
  await db.put('meta', { key: 'app_settings', value: settings });
}

export async function loadUserProfile(): Promise<UserProfile> {
  const db = await getDB();
  const row = await db.get('meta', 'user_profile');
  if (row && typeof row.value === 'object' && row.value !== null) {
    return { ...DEFAULT_PROFILE, ...(row.value as Partial<UserProfile>) };
  }
  return DEFAULT_PROFILE;
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  const db = await getDB();
  await db.put('meta', { key: 'user_profile', value: profile });
}

export async function clearAllLocalData(): Promise<void> {
  const db = await getDB();
  await db.clear('documents');
  await db.clear('drafts');
  await db.clear('meta');
}

export async function seedInitialDocumentsOnce(): Promise<WordDocument[]> {
  const db = await getDB();
  const seededFlag = await db.get('meta', 'initial_seeded_v1');
  const existing = await db.getAll('documents');
  if (seededFlag || existing.length > 0) {
    return existing.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  const now = Date.now();
  const welcomeDoc = createBlankDocument(
    'Welcome to Idrishis Word',
    `<h1>Welcome to Idrishis Word</h1>
    <p class="iw-doc-subtitle">Create. Edit. Format. Anywhere.</p>
    <p>Idrishis Word is a full-featured, offline-capable word processor designed for clean writing, multi-page A4 layout, rich tables, and seamless DOCX, PDF, HTML, TXT, and ODT compatibility.</p>
    <h2>What You Can Do Right Away</h2>
    <ul>
      <li><strong>Rich Formatting:</strong> Customize fonts, sizes, colors, highlights, paragraph spacing, borders, and multi-level lists across desktop and mobile.</li>
      <li><strong>Page Layout &amp; Printing:</strong> Switch between A4, A3, Letter, and Legal paper sizes, adjust margins, add headers, footers, and automatic page numbers.</li>
      <li><strong>Voice Commands (English, Hindi &amp; Hinglish):</strong> Click the microphone icon in the toolbar to dictate or run formatting commands hands-free.</li>
      <li><strong>Offline Auto-Save:</strong> Every keystroke is safeguarded locally in IndexedDB with crash recovery.</li>
    </ul>
    <table>
      <thead>
        <tr>
          <th>Feature</th>
          <th>Supported Formats</th>
          <th>Availability</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Document Import</td>
          <td>DOCX, HTML, TXT, ODT</td>
          <td>Works Offline</td>
        </tr>
        <tr>
          <td>Document Export</td>
          <td>DOCX, PDF, HTML, TXT, ODT</td>
          <td>Works Offline</td>
        </tr>
        <tr>
          <td>AI Writing Assistant</td>
          <td>Improve, Rewrite, Translate, Generate</td>
          <td>Optional Server AI</td>
        </tr>
      </tbody>
    </table>`,
    {
      starred: true,
      fileType: 'iwdoc',
      createdAt: now - 3600_000,
      updatedAt: now - 120_000,
      pageSettings: {
        ...DEFAULT_PAGE_SETTINGS,
        headerText: 'Idrishis Word — Product Overview',
        footerText: 'Created with Idrishis Word',
        showPageNumbers: true,
      },
    },
  );

  const notesDoc = createBlankDocument(
    'Q4 Product Strategy Brief',
    `<h1>Q4 Product Strategy Brief</h1>
    <p><strong>Prepared by:</strong> Product Architecture Team &nbsp;|&nbsp; <strong>Status:</strong> Draft Review</p>
    <h2>1. Executive Summary</h2>
    <p>Our primary objective for the fourth quarter is delivering reliable offline-first productivity across desktop browsers, tablets, and mobile Progressive Web Apps without sacrificing document fidelity.</p>
    <h2>2. Core Milestones</h2>
    <ol>
      <li>Finalize DOCX bidirectional styling preservation for headings, tables, and lists.</li>
      <li>Expand voice command grammar coverage across English, Hindi, and Hinglish workflows.</li>
      <li>Complete A4 and Letter print pagination checks across Chromium and Safari.</li>
    </ol>`,
    {
      shared: true,
      fileType: 'docx',
      createdAt: now - 86400_000,
      updatedAt: now - 1800_000,
    },
  );

  await db.put('documents', welcomeDoc);
  await db.put('documents', notesDoc);
  await db.put('meta', { key: 'initial_seeded_v1', value: true });

  return [welcomeDoc, notesDoc];
}
