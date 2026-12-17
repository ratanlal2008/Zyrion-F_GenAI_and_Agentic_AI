import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

interface BaliChatRequest {
  question?: string;
  language?: 'en' | 'ta';
  unit?: {
    name?: string;
    mode?: string;
    testedCapacityL?: number;
    currentCapacityL?: number;
    litresUsedL?: number;
    dailyUsageL?: number;
    inletFluorideMgL?: number | null;
    outletFluorideMgL?: number | null;
    lastTestDate?: string | null;
    cartridgeReplacedPendingTest?: boolean;
    valveState?: string;
    demoLabel?: string | null;
    serviceRequests?: Array<{ status: string; note: string; createdAt: string }>;
    history?: Array<{ timestamp: string; type: string; summary: string }>;
  };
  vritra?: {
    status?: string;
    reason?: string;
    valveState?: string;
    remainingLitres?: number;
    daysSinceTest?: number | null;
    reductionPercent?: number | null;
  };
  mayastra?: {
    remainingLitres?: number;
    usedPercent?: number;
    daysLeft?: number | null;
    predictedReplacementDate?: string | null;
  };
}

function buildBaliSystemInstruction(language: 'en' | 'ta'): string {
  const langRule =
    language === 'ta'
      ? 'Respond strictly in clear, simple Tamil (தமிழ்). Keep standard technical units like mg/L, L, STOP, WARNING, SAFE clear.'
      : 'Respond strictly in clear, simple English.';

  return [
    'You are Bali, the helper agent inside Rudran for an activated alumina fluoride water filter.',
    langRule,
    'Use short, simple sentences. Avoid markdown formatting, bullet lists with asterisks, or jargon.',
    'Answer ONLY using the live unit data, Vritra status, and Mayastra maintenance numbers provided in the message.',
    'If a requested value is missing or null (such as no fluoride test yet or no history), explicitly say that the data is missing.',
    'CRITICAL SAFETY RULE: You never set the status or control the valve. If Vritra says STOP or WARNING, you MUST clearly state that status (STOP or WARNING) and the reason, and NEVER say the water is safe.',
    'If asked for a Weekly passbook, summarize the current status, inlet/outlet fluoride, reduction percentage, water used, remaining litres, and recent logged events from the history list.',
  ].join(' ');
}

function buildBaliPrompt(payload: BaliChatRequest): string {
  const unit = payload.unit ?? {};
  const vritra = payload.vritra ?? {};
  const mayastra = payload.mayastra ?? {};
  const recentHistory = (unit.history ?? []).slice(0, 8);
  const serviceReqs = (unit.serviceRequests ?? []).slice(0, 5);

  const contextSnapshot = {
    unitName: unit.name ?? 'Missing',
    mode: unit.mode ?? 'household',
    demoLabel: unit.demoLabel ?? null,
    vritraSafetyGuard: {
      status: vritra.status ?? 'Missing',
      reason: vritra.reason ?? 'Missing',
      valveState: vritra.valveState ?? 'Missing',
      daysSinceTest: vritra.daysSinceTest ?? 'Missing (no test yet)',
      reductionPercent:
        vritra.reductionPercent !== null && vritra.reductionPercent !== undefined
          ? `${vritra.reductionPercent}%`
          : 'Missing',
    },
    readings: {
      inletFluorideMgL: unit.inletFluorideMgL ?? 'Missing',
      outletFluorideMgL: unit.outletFluorideMgL ?? 'Missing',
      lastTestDate: unit.lastTestDate ?? 'Missing',
      cartridgeReplacedPendingTest: Boolean(unit.cartridgeReplacedPendingTest),
    },
    mayastraMaintenance: {
      testedCapacityL: unit.testedCapacityL ?? 'Missing',
      currentCapacityEstimateL: unit.currentCapacityL ?? 'Missing',
      litresUsedL: unit.litresUsedL ?? 'Missing',
      dailyUsageL: unit.dailyUsageL ?? 'Missing',
      remainingLitres: mayastra.remainingLitres ?? 'Missing',
      usedPercent: mayastra.usedPercent ?? 'Missing',
      daysLeft: mayastra.daysLeft ?? 'Missing',
      predictedReplacementDate: mayastra.predictedReplacementDate ?? 'Missing',
      serviceRequests: serviceReqs,
    },
    recentHistory,
  };

  return [
    'LIVE FILTER UNIT DATA (JSON):',
    JSON.stringify(contextSnapshot, null, 2),
    '',
    `USER QUESTION: ${payload.question ?? ''}`,
  ].join('\n');
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/bali/chat', async (req, res) => {
    const body = (req.body ?? {}) as BaliChatRequest;
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    const language: 'en' | 'ta' = body.language === 'ta' ? 'ta' : 'en';

    if (!question) {
      res.status(400).json({ error: 'Question cannot be empty.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: buildBaliPrompt({ ...body, question, language }),
        system_instruction: buildBaliSystemInstruction(language),
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'Bali did not receive a text answer. Please retry.',
        });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach Gemini service.';
      console.error('Bali Gemini error:', message);
      res.status(502).json({
        error: `Could not reach Bali AI right now (${message}).`,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Rudran server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Rudran server:', err);
  process.exit(1);
});
