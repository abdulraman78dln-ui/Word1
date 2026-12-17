import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  FileText,
  Languages,
  Loader2,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import {
  checkAIStatus,
  requestAIAssistance,
  type AIAssistAction,
} from '../services/aiService';
import { sanitizeDocumentHtml } from '../services/fileService';

interface AIAssistantPanelProps {
  open: boolean;
  onClose: () => void;
  selectedText: string;
  fullText: string;
  onInsertHtml: (html: string, replaceSelection: boolean) => void;
}

const SELECTION_ACTIONS: Array<{ id: AIAssistAction; label: string; desc: string }> = [
  { id: 'improve', label: 'Improve Writing', desc: 'Enhance clarity and flow' },
  { id: 'grammar', label: 'Fix Grammar', desc: 'Repair punctuation and syntax' },
  { id: 'spelling', label: 'Correct Spelling', desc: 'Fix typos automatically' },
  { id: 'rewrite', label: 'Rewrite Text', desc: 'Rephrase in selected tone' },
  { id: 'summarize', label: 'Summarize', desc: 'Condense key points' },
  { id: 'expand', label: 'Expand Paragraph', desc: 'Add structured depth' },
];

const GENERATE_ACTIONS: Array<{ id: AIAssistAction; label: string; placeholder: string }> = [
  { id: 'generate_letter', label: 'Formal Letter', placeholder: 'e.g. Requesting internship extension from HR manager' },
  { id: 'generate_application', label: 'Application', placeholder: 'e.g. Leave application for 3 days medical rest' },
  { id: 'generate_report', label: 'Report', placeholder: 'e.g. Q4 sales & operational efficiency summary' },
  { id: 'generate_outline', label: 'Document Outline', placeholder: 'e.g. Research paper on renewable microgrids' },
];

export const AIAssistantPanel: React.FC<AIAssistantPanelProps> = ({
  open,
  onClose,
  selectedText,
  fullText,
  onInsertHtml,
}) => {
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outputHtml, setOutputHtml] = useState('');
  const [tone, setTone] = useState('Professional');
  const [targetLanguage, setTargetLanguage] = useState('Hindi');
  const [promptText, setPromptText] = useState('');
  const [activeGenType, setActiveGenType] = useState<AIAssistAction>('generate_letter');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      void checkAIStatus().then(setAiAvailable);
    }
  }, [open]);

  if (!open) return null;

  const sourceText = selectedText.trim() || fullText.trim();

  const runAction = async (action: AIAssistAction, customPrompt?: string) => {
    setError(null);
    setLoading(true);
    try {
      const result = await requestAIAssistance({
        action,
        text: sourceText,
        prompt: customPrompt ?? promptText,
        targetLanguage,
        tone,
      });
      setOutputHtml(sanitizeDocumentHtml(result));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'AI request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    const tmp = document.createElement('div');
    tmp.innerHTML = outputHtml;
    await navigator.clipboard.writeText(tmp.textContent ?? outputHtml);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <aside className="w-full sm:w-96 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-full shrink-0 iw-no-print">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 text-white flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">AI Writing Assistant</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {selectedText.trim() ? 'Using selected text' : 'Using document context'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          aria-label="Close AI panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {aiAvailable === false && (
          <div className="p-3 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-900 dark:text-amber-200">
            AI assistance requires a server-side Gemini key configured in Settings &gt; Secrets. All manual editing and export features continue to work offline.
          </div>
        )}

        <div>
          <div className="text-xs font-semibold text-slate-900 dark:text-white mb-2">Edit &amp; Refine Selection</div>
          <div className="grid grid-cols-2 gap-2">
            {SELECTION_ACTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={loading || !sourceText}
                onClick={() => void runAction(item.id)}
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-left hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <div className="text-xs font-semibold text-slate-900 dark:text-white">{item.label}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.desc}</div>
              </button>
            ))}
          </div>

          <div className="mt-2.5 flex items-center gap-2">
            <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">Rewrite Tone:</label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="flex-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs text-slate-900 dark:text-white"
            >
              <option value="Professional">Professional</option>
              <option value="Concise">Concise</option>
              <option value="Academic">Academic</option>
              <option value="Friendly">Friendly</option>
            </select>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5 text-blue-600" />
              Translate
            </span>
          </div>
          <div className="flex gap-2">
            <select
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi (हिन्दी)</option>
              <option value="Hinglish">Hinglish</option>
              <option value="Spanish">Spanish</option>
              <option value="French">French</option>
              <option value="German">German</option>
              <option value="Arabic">Arabic</option>
            </select>
            <button
              type="button"
              disabled={loading || !sourceText}
              onClick={() => void runAction('translate')}
              className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              Translate
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-purple-600" />
            Generate Document Content
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {GENERATE_ACTIONS.map((gen) => (
              <button
                key={gen.id}
                type="button"
                onClick={() => setActiveGenType(gen.id)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                  activeGenType === gen.id
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {gen.label}
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            placeholder={
              GENERATE_ACTIONS.find((g) => g.id === activeGenType)?.placeholder ||
              'Describe what you want to generate...'
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="button"
            disabled={loading || !promptText.trim()}
            onClick={() => void runAction(activeGenType)}
            className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
            <span>Generate with AI</span>
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {outputHtml && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">AI Suggestion</span>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 hover:text-blue-600 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-800 dark:text-slate-200 max-h-56 overflow-y-auto prose prose-sm dark:prose-invert"
              dangerouslySetInnerHTML={{ __html: outputHtml }}
            />
            <div className="grid grid-cols-2 gap-2">
              {selectedText.trim() && (
                <button
                  type="button"
                  onClick={() => onInsertHtml(outputHtml, true)}
                  className="py-2 px-3 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer"
                >
                  Replace Selection
                </button>
              )}
              <button
                type="button"
                onClick={() => onInsertHtml(outputHtml, false)}
                className={`py-2 px-3 rounded-lg border border-blue-600 text-blue-600 dark:text-blue-400 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/30 cursor-pointer ${
                  selectedText.trim() ? '' : 'col-span-2'
                }`}
              >
                Insert at Cursor
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
