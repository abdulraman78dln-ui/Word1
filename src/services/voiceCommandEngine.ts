export type RibbonTabKey =
  | 'file'
  | 'home'
  | 'insert'
  | 'layout'
  | 'references'
  | 'review'
  | 'view'
  | 'help';

export type ParsedVoiceAction =
  | { type: 'new_document'; label: string; destructive?: boolean }
  | { type: 'open_document'; label: string }
  | { type: 'save_document'; label: string }
  | { type: 'download_document'; label: string }
  | { type: 'export_pdf'; label: string }
  | { type: 'print_document'; label: string }
  | { type: 'bold'; label: string }
  | { type: 'italic'; label: string }
  | { type: 'underline'; label: string }
  | { type: 'font_size'; sizePx: number; label: string }
  | { type: 'font_color'; color: string; colorName: string; label: string }
  | { type: 'align'; align: 'left' | 'center' | 'right' | 'justify'; label: string }
  | { type: 'undo'; label: string }
  | { type: 'redo'; label: string }
  | { type: 'copy'; label: string }
  | { type: 'cut'; label: string; destructive?: boolean }
  | { type: 'paste'; label: string }
  | { type: 'select_all'; label: string }
  | { type: 'delete_selection'; label: string; destructive: true }
  | { type: 'find_text'; query?: string; label: string }
  | { type: 'replace_text'; find?: string; replaceWith?: string; label: string }
  | { type: 'type_text'; text: string; label: string }
  | { type: 'insert_heading'; text?: string; level: 1 | 2 | 3; label: string }
  | { type: 'insert_paragraph'; label: string }
  | { type: 'start_bullet_list'; label: string }
  | { type: 'stop_bullet_list'; label: string }
  | { type: 'insert_table'; rows: number; cols: number; label: string }
  | { type: 'switch_tab'; tab: RibbonTabKey; label: string }
  | { type: 'open_settings'; label: string };

const COLOR_MAP: Record<string, string> = {
  red: '#DC2626',
  lal: '#DC2626',
  'लाल': '#DC2626',
  blue: '#2563EB',
  neela: '#2563EB',
  nila: '#2563EB',
  'नीला': '#2563EB',
  green: '#16A34A',
  hara: '#16A34A',
  'हरा': '#16A34A',
  purple: '#7C3AED',
  baingani: '#7C3AED',
  'बैंगनी': '#7C3AED',
  black: '#0F172A',
  kala: '#0F172A',
  'काला': '#0F172A',
  orange: '#EA580C',
  narangi: '#EA580C',
  'नारंगी': '#EA580C',
  yellow: '#CA8A04',
  peela: '#CA8A04',
  'पीला': '#CA8A04',
  gray: '#475569',
  grey: '#475569',
};

const HINDI_NUMBER_WORDS: Record<string, number> = {
  ek: 1,
  do: 2,
  teen: 3,
  char: 4,
  paanch: 5,
  das: 10,
  barah: 12,
  chaudah: 14,
  solah: 16,
  atharah: 18,
  bees: 20,
  chaubis: 24,
  battis: 32,
  chhattis: 36,
};

function extractNumber(text: string): number | null {
  const digitMatch = text.match(/(\d{1,3})/);
  if (digitMatch) {
    const val = Number(digitMatch[1]);
    if (val >= 8 && val <= 96) return val;
  }
  const lower = text.toLowerCase();
  for (const [word, val] of Object.entries(HINDI_NUMBER_WORDS)) {
    if (lower.includes(word)) return val;
  }
  return null;
}

function extractColor(text: string): { color: string; name: string } | null {
  const lower = text.toLowerCase();
  for (const [key, hex] of Object.entries(COLOR_MAP)) {
    if (lower.includes(key)) {
      return { color: hex, name: key };
    }
  }
  return null;
}

/**
 * Strictly parses English, Hindi, and Hinglish commands.
 * Returns null if unrecognized or ambiguous so unintended actions never fire.
 */
export function parseVoiceCommand(rawTranscript: string): ParsedVoiceAction | null {
  const trimmed = rawTranscript.trim().replace(/[।.!?]+$/g, '').trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();

  // 1. Writing / Dictation commands (preserve original casing for dictated text)
  const typeMatch = trimmed.match(/^(?:type|write|likho|likhiye|लिखो|टाइप करो)\s+(.+)$/i);
  if (typeMatch && typeMatch[1].trim()) {
    const spoken = typeMatch[1].trim();
    return { type: 'type_text', text: spoken, label: `Type "${spoken.slice(0, 40)}${spoken.length > 40 ? '…' : ''}"` };
  }

  // 2. Document Commands
  if (
    /^(create (?:a )?new document|new document|naya document banao|naya doc banao|नया डॉक्यूमेंट बनाओ|नया दस्तावेज़ बनाओ)$/.test(lower) ||
    (lower.includes('नया') && (lower.includes('डॉक्यूमेंट') || lower.includes('दस्तावेज') || lower.includes('फाइल')) && lower.includes('बना'))
  ) {
    return { type: 'new_document', label: 'Create New Document' };
  }

  if (
    /^(open document|open file|document kholo|file kholo|डॉक्यूमेंट खोलो|फाइल खोलो)$/.test(lower)
  ) {
    return { type: 'open_document', label: 'Open Document Browser' };
  }

  if (
    /^(save document|save file|save|file save karo|document save karo|फाइल सेव करो|डॉक्यूमेंट सेव करो|सेव करो)$/.test(lower)
  ) {
    return { type: 'save_document', label: 'Save Document' };
  }

  if (
    /^(download document|download file|download|document download karo|file download karo|डॉक्यूमेंट डाउनलोड करो|फाइल डाउनलोड करो)$/.test(lower)
  ) {
    return { type: 'download_document', label: 'Download Document' };
  }

  if (
    /^(export as pdf|export pdf|download pdf|save as pdf|pdf download karo|pdf export karo|पीडीएफ डाउनलोड करो|पीडीएफ एक्सपोर्ट करो)$/.test(lower)
  ) {
    return { type: 'export_pdf', label: 'Export as PDF' };
  }

  if (
    /^(print document|print|print nikalo|print karo|प्रिंट निकालो|प्रिंट करो)$/.test(lower)
  ) {
    return { type: 'print_document', label: 'Print Document' };
  }

  // 3. Text Formatting
  if (
    /^(make text bold|bold|bold text|text bold karo|टेक्स्ट बोल्ड करो|बोल्ड करो)$/.test(lower)
  ) {
    return { type: 'bold', label: 'Toggle Bold' };
  }

  if (
    /^(make text italic|italic|italicize|text italic karo|टेक्स्ट इटैलिक करो|इटैलिक करो)$/.test(lower)
  ) {
    return { type: 'italic', label: 'Toggle Italic' };
  }

  if (
    /^(underline selected text|underline text|underline|text underline karo|अंडरलाइन करो)$/.test(lower)
  ) {
    return { type: 'underline', label: 'Toggle Underline' };
  }

  if (
    lower.includes('font size') ||
    lower.includes('फॉन्ट साइज') ||
    lower.includes('text size') ||
    (lower.includes('size') && lower.includes('karo'))
  ) {
    const size = extractNumber(lower);
    if (size) {
      return { type: 'font_size', sizePx: size, label: `Set Font Size to ${size}px` };
    }
    return null;
  }

  if (
    lower.includes('font color') ||
    lower.includes('text color') ||
    lower.includes('रंग') ||
    lower.includes('rang') ||
    (lower.includes('color') && (lower.includes('change') || lower.includes('make') || lower.includes('set') || lower.includes('karo')))
  ) {
    const matchedColor = extractColor(lower);
    if (matchedColor) {
      return {
        type: 'font_color',
        color: matchedColor.color,
        colorName: matchedColor.name,
        label: `Change Text Color (${matchedColor.name})`,
      };
    }
    return null;
  }

  if (/^(align text left|align left|left align|बाएं संरेखित करो|left mein align karo)$/.test(lower)) {
    return { type: 'align', align: 'left', label: 'Align Left' };
  }
  if (/^(align text center|align center|center align|center text|बीच में करो|center karo)$/.test(lower)) {
    return { type: 'align', align: 'center', label: 'Align Center' };
  }
  if (/^(align text right|align right|right align|दाएं संरेखित करो|right mein align karo)$/.test(lower)) {
    return { type: 'align', align: 'right', label: 'Align Right' };
  }
  if (/^(justify paragraph|justify text|justify|जस्टिफाई करो)$/.test(lower)) {
    return { type: 'align', align: 'justify', label: 'Justify Paragraph' };
  }

  // 4. Editing
  if (
    /^(undo|pichhla kaam wapas karo|pichla kaam wapas karo|wapas karo|पिछला काम वापस करो|अनडू करो)$/.test(lower)
  ) {
    return { type: 'undo', label: 'Undo' };
  }
  if (/^(redo|dobara karo|रीडू करो)$/.test(lower)) {
    return { type: 'redo', label: 'Redo' };
  }
  if (/^(copy|copy text|copy selected text|कॉपी करो)$/.test(lower)) {
    return { type: 'copy', label: 'Copy Selection' };
  }
  if (/^(cut|cut text|cut selected text|कट करो)$/.test(lower)) {
    return { type: 'cut', label: 'Cut Selection', destructive: true };
  }
  if (/^(paste|paste text|पेस्ट करो)$/.test(lower)) {
    return { type: 'paste', label: 'Paste from Clipboard' };
  }
  if (/^(select all|sab select karo|सभी चुनें|सब सेलेक्ट करो)$/.test(lower)) {
    return { type: 'select_all', label: 'Select All' };
  }
  if (/^(delete selected text|delete selection|delete text|चयनित टेक्स्ट हटाओ|selected text delete karo)$/.test(lower)) {
    return { type: 'delete_selection', label: 'Delete Selected Text', destructive: true };
  }

  const findMatch = trimmed.match(/^(?:find text|find|search|खोजो)\s*(.*)$/i);
  if (findMatch && (lower.startsWith('find') || lower.startsWith('खोजो'))) {
    const q = findMatch[1]?.trim();
    return { type: 'find_text', query: q || undefined, label: q ? `Find "${q}"` : 'Open Find & Replace' };
  }

  if (lower.startsWith('replace text') || lower === 'replace' || lower === 'बदलो') {
    return { type: 'replace_text', label: 'Open Find & Replace' };
  }

  // 5. Structural Writing Commands
  const headingMatch = trimmed.match(/^(?:insert heading|add heading|heading)\s*(.*)$/i);
  if (headingMatch && (lower.includes('insert heading') || lower.includes('add heading') || lower === 'heading')) {
    const headingText = headingMatch[1]?.trim();
    return { type: 'insert_heading', text: headingText || undefined, level: 2, label: 'Insert Heading' };
  }

  if (
    /^(insert a new paragraph|insert new paragraph|new paragraph|naya paragraph banao|naya para banao|नया पैराग्राफ बनाओ)$/.test(lower)
  ) {
    return { type: 'insert_paragraph', label: 'Insert New Paragraph' };
  }

  if (/^(start a bullet list|start bullet list|bullet list|bullet list shuru karo|बुलेट लिस्ट शुरू करो)$/.test(lower)) {
    return { type: 'start_bullet_list', label: 'Start Bullet List' };
  }

  if (/^(stop bullet list|end bullet list|bullet list band karo|बुलेट लिस्ट बंद करो)$/.test(lower)) {
    return { type: 'stop_bullet_list', label: 'Stop Bullet List' };
  }

  if (/^(insert a table|insert table|add table|table banao|टेबल डालो|टेबल बनाओ)$/.test(lower)) {
    return { type: 'insert_table', rows: 3, cols: 3, label: 'Insert 3×3 Table' };
  }

  // 6. Navigation
  if (/^(go to home|open home|home tab|होम पर जाओ|होम टैब खोलो)$/.test(lower)) {
    return { type: 'switch_tab', tab: 'home', label: 'Go to Home Tab' };
  }
  if (/^(open insert tab|go to insert|insert tab|इंसर्ट टैब खोलो)$/.test(lower)) {
    return { type: 'switch_tab', tab: 'insert', label: 'Open Insert Tab' };
  }
  if (/^(open layout tab|go to layout|layout tab|लेआउट टैब खोलो)$/.test(lower)) {
    return { type: 'switch_tab', tab: 'layout', label: 'Open Layout Tab' };
  }
  if (/^(open review tab|go to review|review tab|रिव्यू टैब खोलो)$/.test(lower)) {
    return { type: 'switch_tab', tab: 'review', label: 'Open Review Tab' };
  }
  if (/^(open settings|settings|सेटिंग्स खोलो)$/.test(lower)) {
    return { type: 'open_settings', label: 'Open Settings' };
  }

  return null;
}

export function speakFeedback(text: string, lang: 'en-US' | 'hi-IN' | 'en-IN', enabled: boolean): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 1.05;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis failures gracefully
  }
}
