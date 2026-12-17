import React, { useEffect, useState } from 'react';
import { RotateCcw, Send, Square, Volume2 } from 'lucide-react';
import type {
  BaliMessage,
  FilterUnit,
  Language,
  MayastraProjection,
  OperationMode,
  VritraEvaluation,
} from '../types/rudran';
import { getStatusPalette, StatusLabel } from './StatusBadge';

interface BaliTabProps {
  unit: FilterUnit;
  mode: OperationMode;
  vritra: VritraEvaluation;
  mayastra: MayastraProjection;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
}

const QUICK_PROMPTS: Array<{ id: string; label: string; taLabel: string }> = [
  { id: 'ok', label: 'Is my water OK?', taLabel: 'என் தண்ணீர் பாதுகாப்பானதா?' },
  { id: 'stop', label: 'Why did it stop?', taLabel: 'வடிகட்டி ஏன் நின்றது?' },
  {
    id: 'change',
    label: 'When should I change the cartridge?',
    taLabel: 'கார்ட்ரிட்ஜை எப்போது மாற்ற வேண்டும்?',
  },
  {
    id: 'passbook',
    label: 'Weekly passbook',
    taLabel: 'வாராந்திர பாஸ்புக்',
  },
];

export function BaliTab({
  unit,
  mode,
  vritra,
  mayastra,
  language,
  onChangeLanguage,
}: BaliTabProps) {
  const [messages, setMessages] = useState<BaliMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastFailedQuestion, setLastFailedQuestion] = useState<string | null>(
    null
  );
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  async function askBali(questionText: string, isRetry = false) {
    const clean = questionText.trim();
    if (!clean || loading) return;

    setErrorNotice(null);
    setLastFailedQuestion(null);

    if (!isRetry) {
      const userMsg: BaliMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        text: clean,
        language,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
    }
    setLoading(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 20_000);

    try {
      const response = await fetch('/api/bali/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          question: clean,
          language,
          unit: {
            ...unit,
            mode,
          },
          vritra,
          mayastra,
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'Bali could not respond right now.');
      }

      const assistantMsg: BaliMessage = {
        id: `bali-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        language,
        timestamp: new Date().toISOString(),
        statusAtReply: vritra.status,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error && err.name === 'AbortError'
          ? 'Bali took too long to respond. Please retry.'
          : err instanceof Error
          ? err.message
          : 'Unable to reach Bali AI.';
      setErrorNotice(errMsg);
      setLastFailedQuestion(clean);
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    askBali(input, false);
  }

  function handleReadAloud(msg: BaliMessage) {
    setSpeechNotice(null);
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechNotice('Browser speech synthesis is not supported here.');
      return;
    }

    const synth = window.speechSynthesis;
    if (speakingId === msg.id) {
      synth.cancel();
      setSpeakingId(null);
      return;
    }

    synth.cancel();
    const voices = synth.getVoices();
    const targetPrefix = msg.language === 'ta' ? 'ta' : 'en';
    const matchingVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith(targetPrefix)
    );

    if (msg.language === 'ta' && !matchingVoice) {
      setSpeechNotice(
        'No Tamil voice is installed in this browser. Read the Tamil text reply above.'
      );
      return;
    }

    const utterance = new SpeechSynthesisUtterance(msg.text);
    if (matchingVoice) {
      utterance.voice = matchingVoice;
      utterance.lang = matchingVoice.lang;
    } else {
      utterance.lang = msg.language === 'ta' ? 'ta-IN' : 'en-US';
    }

    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => {
      setSpeakingId(null);
      setSpeechNotice('Unable to play speech in this browser.');
    };

    setSpeakingId(msg.id);
    synth.speak(utterance);
  }

  const palette = getStatusPalette(vritra.status);

  return (
    <div className="space-y-6">
      {/* Header + Language Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-black">
            Bali · Generative AI Helper
          </h1>
          <p className="text-sm text-neutral-600">
            Answers in short sentences strictly from {unit.name} readings and
            Vritra&apos;s status.
          </p>
        </div>

        <div
          role="group"
          aria-label="Language switch"
          className="inline-flex items-center p-1 rounded-xl bg-neutral-100 border border-neutral-200 self-start"
        >
          <button
            type="button"
            onClick={() => onChangeLanguage('en')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              language === 'en'
                ? 'bg-black text-white'
                : 'text-neutral-700 hover:text-black'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onChangeLanguage('ta')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              language === 'ta'
                ? 'bg-black text-white'
                : 'text-neutral-700 hover:text-black'
            }`}
          >
            Tamil (தமிழ்)
          </button>
        </div>
      </div>

      {/* Live Vritra Grounding Bar */}
      <div
        className={`rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs ${palette.card}`}
      >
        <div className="flex items-center gap-2.5">
          <StatusLabel status={vritra.status} compact />
          <span className={palette.subtext}>{vritra.reason}</span>
        </div>
        <span className="text-neutral-700 tabular-nums">
          {unit.name} · Valve {vritra.valveState}
        </span>
      </div>

      {/* Quick Prompt Buttons */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => {
          const text = language === 'ta' ? q.taLabel : q.label;
          return (
            <button
              key={q.id}
              type="button"
              disabled={loading}
              onClick={() => askBali(text, false)}
              className="px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-xs sm:text-sm font-medium text-black hover:border-black disabled:opacity-50 transition-colors cursor-pointer"
            >
              {text}
            </button>
          );
        })}
      </div>

      {/* Conversation Area */}
      <section
        aria-label="Bali conversation"
        className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-5"
      >
        {messages.length === 0 && !loading && !errorNotice ? (
          <div className="py-8 text-center space-y-2">
            <p className="text-sm font-medium text-black">
              Ask Bali a question about {unit.name}
            </p>
            <p className="text-xs text-neutral-500 max-w-md mx-auto">
              Choose a quick prompt above or type your own question below. Bali
              never overrides Vritra&apos;s safety status or valve.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col gap-2 ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-black text-white'
                      : 'bg-neutral-50 border border-neutral-200 text-black'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>

                {msg.role === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => handleReadAloud(msg)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-black cursor-pointer px-1 py-0.5"
                  >
                    {speakingId === msg.id ? (
                      <>
                        <Square className="w-3.5 h-3.5" />
                        <span>Stop reading</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Read aloud</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            ))}

            {loading && (
              <div className="text-xs text-neutral-500 py-2">
                Bali is checking live filter readings...
              </div>
            )}
          </div>
        )}

        {speechNotice && (
          <p
            role="status"
            className="text-xs text-neutral-900 bg-neutral-100 border border-neutral-300 rounded-xl px-3.5 py-2.5"
          >
            {speechNotice}
          </p>
        )}

        {/* API Error State with Current Status & Retry */}
        {errorNotice && (
          <div
            role="alert"
            className="rounded-xl border-2 border-black bg-neutral-50 p-4 space-y-3"
          >
            <div className="space-y-1">
              <p className="text-xs font-semibold text-black">
                Current Vritra status: {vritra.status} (Valve{' '}
                {vritra.valveState})
              </p>
              <p className="text-xs text-neutral-700">{vritra.reason}</p>
              <p className="text-xs text-neutral-700 pt-1">{errorNotice}</p>
            </div>
            {lastFailedQuestion && (
              <button
                type="button"
                onClick={() => askBali(lastFailedQuestion, true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-neutral-300 text-xs font-medium text-black hover:border-black cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}

        {/* Chat Input Form */}
        <form
          onSubmit={handleFormSubmit}
          className="flex items-center gap-2 pt-2 border-t border-neutral-200"
        >
          <label htmlFor="bali-input" className="sr-only">
            Ask Bali a question
          </label>
          <input
            id="bali-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              language === 'ta'
                ? 'கேள்வி கேளுங்கள் (உதா: என் தண்ணீர் பாதுகாப்பானதா?)'
                : 'Ask about fluoride status, capacity, or maintenance...'
            }
            className="flex-1 h-11 rounded-xl border border-neutral-300 px-3.5 text-sm text-black focus:border-black focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send question"
            className="h-11 px-4 rounded-xl bg-black text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-40 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Ask</span>
          </button>
        </form>
      </section>
    </div>
  );
}
