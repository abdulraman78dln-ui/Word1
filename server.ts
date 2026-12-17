import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

type AIAction =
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

const ACTION_INSTRUCTIONS: Record<AIAction, string> = {
  improve:
    'Improve the writing quality, clarity, flow, and professionalism while preserving the original meaning. Return only the improved text in clean HTML paragraphs/lists if appropriate, with no preamble.',
  grammar:
    'Fix all grammar, punctuation, and syntax errors while keeping the author’s voice and meaning intact. Return only the corrected text, with no extra commentary.',
  spelling:
    'Correct all spelling mistakes and typos while preserving formatting and phrasing. Return only the corrected text.',
  rewrite:
    'Rewrite the provided text clearly and effectively in the requested tone. Return only the rewritten text.',
  summarize:
    'Provide a concise, well-structured summary capturing the key points of the text. Return clean HTML (<p>, <ul>, <li>) with no markdown fences.',
  expand:
    'Expand the provided text into well-developed, detailed, professional paragraphs while staying faithful to the core points. Return clean HTML (<p>) with no markdown fences.',
  translate:
    'Translate the provided text accurately into the requested target language while keeping tone and meaning natural. Return only the translated text.',
  generate_letter:
    'Draft a complete, well-formatted formal letter based on the user’s prompt. Use clean semantic HTML tags (<p>, <strong>, <br>) suitable for insertion into a word processor. Do not wrap in markdown code blocks.',
  generate_application:
    'Draft a complete, formal application (such as a job, academic, or leave application) based on the user’s prompt. Use clean semantic HTML tags (<h2>, <p>, <ul>, <li>, <strong>). Do not wrap in markdown code blocks.',
  generate_report:
    'Generate a structured, professional report with clear headings, executive summary, key findings, and recommendations based on the user’s prompt. Use clean semantic HTML tags (<h1>, <h2>, <h3>, <p>, <ul>, <li>, <strong>). Do not wrap in markdown code blocks.',
  generate_outline:
    'Generate a comprehensive, well-organized document outline with sections and bullet points based on the user’s prompt. Use clean semantic HTML tags (<h2>, <h3>, <ul>, <li>, <p>). Do not wrap in markdown code blocks.',
  custom:
    'Follow the user’s writing instruction carefully. Return clean semantic HTML suitable for a word processor without markdown code fences.',
};

app.get('/api/ai/status', (_req, res) => {
  const available = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
  res.json({ available });
});

app.post('/api/ai/assist', async (req, res) => {
  try {
    const { action, text, prompt, targetLanguage, tone } = req.body ?? {};

    if (!action || typeof action !== 'string' || !(action in ACTION_INSTRUCTIONS)) {
      res.status(400).json({ error: 'Invalid AI assistant action.' });
      return;
    }

    const safeText = typeof text === 'string' ? text.slice(0, 30000) : '';
    const safePrompt = typeof prompt === 'string' ? prompt.slice(0, 4000) : '';
    const safeLanguage = typeof targetLanguage === 'string' ? targetLanguage.slice(0, 60) : 'English';
    const safeTone = typeof tone === 'string' ? tone.slice(0, 60) : 'Professional';

    if (!safeText.trim() && !safePrompt.trim()) {
      res.status(400).json({ error: 'Please select text or provide a writing prompt.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets to enable AI writing assistance. The document editor works fully offline without AI.',
      });
      return;
    }

    const typedAction = action as AIAction;
    let userInput = '';
    if (typedAction === 'translate') {
      userInput = `Target language: ${safeLanguage}\n\nText to translate:\n${safeText || safePrompt}`;
    } else if (typedAction === 'rewrite') {
      userInput = `Desired tone: ${safeTone}\n\nText to rewrite:\n${safeText || safePrompt}`;
    } else if (
      typedAction === 'generate_letter' ||
      typedAction === 'generate_application' ||
      typedAction === 'generate_report' ||
      typedAction === 'generate_outline'
    ) {
      userInput = `Request:\n${safePrompt || safeText}${safeText && safePrompt ? `\n\nContext from document:\n${safeText}` : ''}`;
    } else {
      userInput = `${safePrompt ? `Instruction: ${safePrompt}\n\n` : ''}Text:\n${safeText}`;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction: `${ACTION_INSTRUCTIONS[typedAction]} Never include markdown code fences like \`\`\`html.`,
      input: userInput,
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const rawOutput = (interaction.output_text ?? '').trim();
    const cleanedOutput = rawOutput
      .replace(/^```html\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    if (!cleanedOutput) {
      res.status(502).json({ error: 'AI did not return any text. Please try again.' });
      return;
    }

    res.json({ result: cleanedOutput });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'AI service error.';
    if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
      res.status(401).json({
        error: 'Gemini API key is invalid or missing permissions. Check Settings > Secrets.',
      });
      return;
    }
    if (message.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'AI quota exceeded. Please try again shortly or check your API billing tier.',
      });
      return;
    }
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Idrishis Word server running at http://localhost:${PORT}`);
  });
}

startServer();
