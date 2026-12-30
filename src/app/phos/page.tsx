'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Check, Copy, Send, Sparkles } from 'lucide-react';
import { PHOS_STARTER_PROMPTS } from '@/lib/site-data';
import HoldToConfirm from '@/components/HoldToConfirm';
import { useToast } from '@/components/ToastProvider';
import { EdgeGlow, IconSwap, TextMorph } from '@/components/MotionPrimitives';

type Message = { id: string; role: 'user' | 'assistant'; content: string };

const INITIAL_MESSAGE: Message = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Welcome — I am PHOS. I can help you explore Scripture, understand Christian doctrine, discover reading plans, or reflect on a message you heard on In His Presence.',
};

export default function PhosPage() {
  const { notify } = useToast();
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, busy]);

  async function sendPrompt(rawPrompt: string) {
    const prompt = rawPrompt.trim();
    if (!prompt || busy) return;

    const userMsg: Message = { id: `u-${Date.now()}`, role: 'user', content: prompt };
    const nextMessages = [...messages, userMsg].slice(-20);
    setMessages(nextMessages);
    setInput('');
    setBusy(true);
    setError('');

    try {
      const response = await fetch('/api/phos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map(({ role, content }) => ({ role, content })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setInput(prompt);
        throw new Error(data.error || 'PHOS could not respond just now.');
      }
      if (typeof data.answer !== 'string' || !data.answer.trim()) {
        throw new Error('PHOS returned an empty response. Please try again.');
      }
      setMessages(current => [
        ...current,
        { id: `a-${Date.now()}`, role: 'assistant' as const, content: String(data.answer) },
      ].slice(-20));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendPrompt(input);
  }

  async function copyMessage(message: Message) {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedId(message.id);
      notify('Response copied.', 'ok');
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      notify('Could not copy automatically.', 'warn');
    }
  }

  function resetConversation() {
    setMessages([INITIAL_MESSAGE]);
    setError('');
    setInput('');
    notify('Conversation cleared.', 'info');
  }

  return (
    <div className="app-container page-band rise-in">
      <div style={{ marginBottom: 24 }}>
        <Link href="/" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0 }}>
          <ArrowLeft size={15} /> Back to sanctuary
        </Link>
      </div>

      <div className="phos-layout">
        <aside className="phos-aside">
          <div className="phos-visual">
            <Image
              src="/images/sanctuary-light.jpg"
              alt="Shaft of warm golden light crossing dark slate stone above still water"
              fill
              sizes="300px"
            />
            <div className="phos-visual-caption">
              <span className="eyebrow" style={{ color: '#dab878', marginBottom: 4 }}>The Bride · PHOS</span>
              <strong>Light for reflection.</strong>
              <span>Grounded, respectful Scripture companion</span>
            </div>
          </div>

          <div className="surface" style={{ padding: 20, display: 'grid', gap: 10 }}>
            <span className="eyebrow">
              <Sparkles size={13} aria-hidden="true" /> Responsible Guidance
            </span>
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: 'var(--ink-secondary)' }}>
              PHOS is an AI companion designed to support Bible exploration and learning. It is not a pastor, counselor, medical adviser, or substitute for local church fellowship.
            </p>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--ink-muted)' }}>
              Please avoid sharing passwords, payment details, or private medical information.
            </p>
          </div>
        </aside>

        <EdgeGlow as="section" className="phos-chat-panel" aria-label="PHOS conversation workspace">
          <header className="phos-chat-header">
            <div>
              <h1 className="font-serif" style={{ fontSize: 32, lineHeight: 1.08 }}>
                Meet <em style={{ color: 'var(--accent)' }}>PHOS.</em>
              </h1>
              <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                Ask about Scripture, theology, Christian living, or listening themes.
              </span>
            </div>
            <HoldToConfirm
              label="Clear chat"
              holdingLabel="Clearing…"
              disabled={messages.length <= 1 || busy}
              onConfirm={resetConversation}
            />
          </header>

          <div className="phos-messages" aria-live="polite">
            {messages.map((message, idx) => (
              <article
                key={message.id}
                className={`phos-bubble stagger-item${message.role === 'user' ? ' is-user' : ''}`}
                style={{ '--stagger-i': Math.min(idx, 6) } as React.CSSProperties}
              >
                <div className="phos-bubble-head">
                  <span>{message.role === 'user' ? 'You' : 'PHOS'}</span>
                  {message.role === 'assistant' && message.id !== 'welcome' && (
                    <button
                      type="button"
                      onClick={() => void copyMessage(message)}
                      aria-label="Copy PHOS response"
                      style={{
                        border: 0,
                        background: 'transparent',
                        color: 'var(--ink-muted)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 10,
                        letterSpacing: '0.08em',
                      }}
                    >
                      <IconSwap
                        active={copiedId === message.id}
                        size={12}
                        whenTrue={<Check size={12} />}
                        whenFalse={<Copy size={12} />}
                      />
                      <TextMorph text={copiedId === message.id ? 'Copied' : 'Copy'} />
                    </button>
                  )}
                </div>
                <p>{message.content}</p>
              </article>
            ))}

            {busy && (
              <div className="phos-bubble" role="status">
                <div className="phos-bubble-head"><span>PHOS</span></div>
                <div style={{ display: 'grid', gap: 8 }}>
                  <div className="skeleton" style={{ height: 12, width: '78%' }} />
                  <div className="skeleton" style={{ height: 12, width: '56%' }} />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {messages.length === 1 && !busy && (
            <div className="phos-starters" aria-label="Suggested reflections">
              {PHOS_STARTER_PROMPTS.map((prompt, idx) => (
                <button
                  key={prompt}
                  type="button"
                  className="phos-starter stagger-item"
                  style={{ '--stagger-i': idx } as React.CSSProperties}
                  onClick={() => void sendPrompt(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {error && (
            <div className="notice notice-err" role="alert" style={{ margin: '0 20px 14px' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="phos-composer">
            <textarea
              className="textarea"
              style={{ minHeight: 56, maxHeight: 160, flex: 1 }}
              aria-label="Message PHOS"
              value={input}
              onChange={event => setInput(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  void sendPrompt(input);
                }
              }}
              placeholder="What would you like to explore in Scripture?"
              rows={2}
              maxLength={4000}
              disabled={busy}
            />
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: 50, height: 50, padding: 0, flexShrink: 0 }}
              disabled={busy || !input.trim()}
              aria-label="Send message to PHOS"
            >
              <Send size={17} />
            </button>
          </form>
        </EdgeGlow>
      </div>
    </div>
  );
}
