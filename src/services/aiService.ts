export type AIAssistAction =
  | 'improve'
  | 'grammar'
  | 'spelling'
  | 'rewrite'
  | 'summarize'
  | 'expand'
  | 'translate'
  | 'generate_letter'
  | 'generate_application'
  | 'generate_report'
  | 'generate_outline'
  | 'custom';

export interface AIAssistPayload {
  action: AIAssistAction;
  text?: string;
  prompt?: string;
  targetLanguage?: string;
  tone?: string;
}

export async function checkAIStatus(): Promise<boolean> {
  try {
    const res = await fetch('/api/ai/status');
    if (!res.ok) return false;
    const data = (await res.json()) as { available?: boolean };
    return Boolean(data.available);
  } catch {
    return false;
  }
}

export async function requestAIAssistance(payload: AIAssistPayload): Promise<string> {
  const res = await fetch('/api/ai/assist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await res.json()) as { result?: string; error?: string };
  if (!res.ok || !data.result) {
    throw new Error(data.error || 'AI Writing Assistant request failed.');
  }
  return data.result;
}
