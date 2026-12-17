import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Mic,
  MicOff,
  Send,
  Volume2,
  X,
} from 'lucide-react';
import {
  parseVoiceCommand,
  speakFeedback,
  type ParsedVoiceAction,
} from '../services/voiceCommandEngine';
import type { VoiceLanguage } from '../types/document';

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEvent extends Event {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResult;
  };
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface VoiceAssistantModalProps {
  open: boolean;
  onClose: () => void;
  language: VoiceLanguage;
  onChangeLanguage: (lang: VoiceLanguage) => void;
  voiceFeedbackEnabled: boolean;
  onExecuteAction: (action: ParsedVoiceAction) => void;
}

const SAMPLE_COMMANDS = [
  { label: 'Bold', cmd: 'Make text bold' },
  { label: 'Size 18', cmd: 'फॉन्ट साइज 18 करो' },
  { label: 'Red Color', cmd: 'टेक्स्ट को लाल रंग करो' },
  { label: 'Bullet List', cmd: 'Start a bullet list' },
  { label: 'Table', cmd: 'Insert a table' },
  { label: 'Save', cmd: 'फाइल सेव करो' },
  { label: 'PDF', cmd: 'पीडीएफ डाउनलोड करो' },
  { label: 'Undo', cmd: 'पिछला काम वापस करो' },
];

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  open,
  onClose,
  language,
  onChangeLanguage,
  voiceFeedbackEnabled,
  onExecuteAction,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [recognizedText, setRecognizedText] = useState('');
  const [manualCommand, setManualCommand] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingDestructive, setPendingDestructive] = useState<ParsedVoiceAction | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const getSpeechConstructor = (): (new () => BrowserSpeechRecognition) | null => {
    if (typeof window === 'undefined') return null;
    const w = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    return w.SpeechRecognition || w.webkitSpeechRecognition || null;
  };

  const isSpeechSupported = Boolean(getSpeechConstructor());

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  useEffect(() => {
    if (!open) {
      stopListening();
      setPendingDestructive(null);
    }
    return () => {
      stopListening();
    };
  }, [open]);

  const handleTranscriptExecution = (transcript: string) => {
    setRecognizedText(transcript);
    setErrorMessage(null);
    setStatusMessage(null);

    const parsed = parseVoiceCommand(transcript);
    if (!parsed) {
      setErrorMessage(
        `Command not recognized: "${transcript}". Say "Help" phrases like "Make text bold", "Type Hello", or "फाइल सेव करो".`,
      );
      speakFeedback('Command not recognized', language, voiceFeedbackEnabled);
      return;
    }

    if ('destructive' in parsed && parsed.destructive) {
      setPendingDestructive(parsed);
      speakFeedback(`Confirm ${parsed.label}?`, language, voiceFeedbackEnabled);
      return;
    }

    onExecuteAction(parsed);
    setStatusMessage(`Executed: ${parsed.label}`);
    speakFeedback(parsed.label, language, voiceFeedbackEnabled);
  };

  const startListening = () => {
    const SpeechCtor = getSpeechConstructor();
    if (!SpeechCtor) {
      setErrorMessage(
        'Speech Recognition is not supported in this browser. You can type a command below or use keyboard & toolbar controls.',
      );
      return;
    }

    stopListening();
    setErrorMessage(null);
    setStatusMessage(null);
    setPendingDestructive(null);

    try {
      const rec = new SpeechCtor();
      rec.lang = language;
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;

      let latestFinal = '';

      rec.onresult = (event) => {
        let interim = '';
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res[0]?.transcript ?? '';
          if (res.isFinal) {
            latestFinal = text;
          } else {
            interim += text;
          }
        }
        setRecognizedText(latestFinal || interim);
        if (latestFinal) {
          handleTranscriptExecution(latestFinal);
          setIsListening(false);
        }
      };

      rec.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setErrorMessage('Microphone permission denied. Allow microphone access in your browser settings or type a command below.');
        } else if (event.error === 'no-speech') {
          setErrorMessage('No speech detected. Tap the microphone and speak clearly.');
        } else if (event.error !== 'aborted') {
          setErrorMessage(`Voice recognition error: ${event.error}`);
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setErrorMessage('Unable to start microphone capture.');
    }
  };

  if (!open) return null;

  return (
    <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[420px] z-50 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden iw-no-print">
      <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <div className="flex items-center gap-2">
          <Volume2 className="w-4 h-4" />
          <span className="text-sm font-semibold">Idrishis Voice Control</span>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value as VoiceLanguage)}
            className="rounded-md bg-white/15 border border-white/25 px-2 py-1 text-xs font-medium text-white focus:outline-none"
            aria-label="Voice language"
          >
            <option value="en-US" className="text-slate-900">English</option>
            <option value="hi-IN" className="text-slate-900">हिन्दी (Hindi)</option>
            <option value="en-IN" className="text-slate-900">Hinglish</option>
          </select>
          <button
            type="button"
            onClick={() => {
              stopListening();
              onClose();
            }}
            className="p-1 rounded-md hover:bg-white/20 cursor-pointer"
            aria-label="Close voice assistant"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="flex items-center gap-4">
          <div className="relative flex items-center justify-center shrink-0">
            {isListening && (
              <span className="absolute inset-0 rounded-full bg-blue-500/30 iw-voice-pulse" />
            )}
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              className={`relative z-10 w-14 h-14 rounded-full flex items-center justify-center text-white shadow-md transition-colors cursor-pointer ${
                isListening
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
              aria-label={isListening ? 'Stop listening' : 'Start listening'}
            >
              {isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>
          </div>

          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">
              {isListening
                ? 'Listening… Speak a command now'
                : isSpeechSupported
                  ? 'Tap microphone to speak a command'
                  : 'Speech API unavailable — use text command input'}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
              {recognizedText ? `"${recognizedText}"` : 'Supports English, हिन्दी & Hinglish'}
            </p>
            {isListening && (
              <button
                type="button"
                onClick={stopListening}
                className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                Cancel listening
              </button>
            )}
          </div>
        </div>

        {pendingDestructive && (
          <div className="p-3 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Confirm: {pendingDestructive.label}?</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onExecuteAction(pendingDestructive);
                  setStatusMessage(`Executed: ${pendingDestructive.label}`);
                  speakFeedback(pendingDestructive.label, language, voiceFeedbackEnabled);
                  setPendingDestructive(null);
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingDestructive(null);
                  setStatusMessage('Command cancelled.');
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {statusMessage && (
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {errorMessage}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!manualCommand.trim()) return;
            handleTranscriptExecution(manualCommand);
            setManualCommand('');
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={manualCommand}
            onChange={(e) => setManualCommand(e.target.value)}
            placeholder='Type command (e.g. "Make text bold" or "फाइल सेव करो")'
            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            className="p-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
            title="Run voice command"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        <div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
            Quick Command Examples
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_COMMANDS.map((item) => (
              <button
                key={item.cmd}
                type="button"
                onClick={() => handleTranscriptExecution(item.cmd)}
                className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:border-blue-300 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
