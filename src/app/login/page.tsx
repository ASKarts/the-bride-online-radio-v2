'use client';

import { FormEvent, Suspense, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, KeyRound, LockKeyhole, Mail } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { BrandLogoMark } from '@/components/HoldToConfirm';

type Mode = 'signin' | 'signup' | 'forgot';

function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/';
  return raw;
}

function LoginForm() {
  const params = useSearchParams();
  const initialMode = params.get('mode') === 'signup' ? 'signup' : params.get('mode') === 'forgot' ? 'forgot' : 'signin';
  const nextPath = safeNextPath(params.get('next'));

  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (params.get('error') === 'confirmation') {
      setError('That confirmation link could not be verified or has expired. Please request a new one.');
    }
  }, [params]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const supabase = createClient();
      if (mode === 'forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        });
        if (resetError) throw resetError;
        setNotice('If an account exists for that email, a password reset link has been sent.');
      } else if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
            data: { display_name: name.trim() },
          },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setNotice('Check your email for a confirmation link to finish creating your account.');
        } else {
          window.location.href = nextPath;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        window.location.href = nextPath;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Authentication could not be completed.');
    } finally {
      setBusy(false);
    }
  }

  async function sendMagicLink() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const supabase = createClient();
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });
      if (otpError) throw otpError;
      setNotice('A password-free sign-in link has been sent if the address is eligible. Check your inbox.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send sign-in link.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-card rise-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Link href="/" className="brand-link">
          <span className="brand-mark">
            <BrandLogoMark size={18} />
          </span>
          <span className="brand-wordmark">
            <strong>The Bride</strong>
            <span>Online Radio</span>
          </span>
        </Link>
        <Link href="/" className="btn btn-ghost btn-sm">
          <ArrowLeft size={14} /> Home
        </Link>
      </div>

      <div>
        <span className="eyebrow">Member Access</span>
        <h1 className="page-title" style={{ marginTop: 10, fontSize: 'clamp(2rem, 3.6vw, 2.8rem)' }}>
          {mode === 'signin' ? (
            <>Welcome <em>back.</em></>
          ) : mode === 'signup' ? (
            <>Make room for <em>more.</em></>
          ) : (
            <>Reset your <em>password.</em></>
          )}
        </h1>
        <p style={{ margin: '8px 0 0', fontSize: 14, color: 'var(--ink-muted)' }}>
          {mode === 'forgot'
            ? 'Enter the email address associated with your account and we will send a recovery link.'
            : 'Keep your profile, saved Scripture, community discussions, and verification status in one place.'}
        </p>
      </div>

      {mode !== 'forgot' && (
        <div className="tabs" role="tablist" aria-label="Authentication mode" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            className={`tab-btn${mode === 'signin' ? ' is-active' : ''}`}
            style={{ justifyContent: 'center' }}
            onClick={() => { setMode('signin'); setError(''); setNotice(''); }}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={`tab-btn${mode === 'signup' ? ' is-active' : ''}`}
            style={{ justifyContent: 'center' }}
            onClick={() => { setMode('signup'); setError(''); setNotice(''); }}
          >
            Create account
          </button>
        </div>
      )}

      <form onSubmit={submit} style={{ display: 'grid', gap: 16 }}>
        {mode === 'signup' && (
          <div className="field">
            <label htmlFor="auth-name">Display name</label>
            <input
              id="auth-name"
              className="input"
              value={name}
              onChange={event => setName(event.target.value)}
              placeholder="How should we address you?"
              autoComplete="name"
              required
              maxLength={80}
            />
          </div>
        )}

        <div className="field">
          <label htmlFor="auth-email">Email address</label>
          <div style={{ position: 'relative' }}>
            <Mail size={16} aria-hidden="true" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
            <input
              id="auth-email"
              type="email"
              className="input"
              style={{ paddingLeft: 42 }}
              value={email}
              onChange={event => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>
        </div>

        {mode !== 'forgot' && (
          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="auth-password">Password</label>
              {mode === 'signin' && (
                <button
                  type="button"
                  onClick={() => { setMode('forgot'); setError(''); setNotice(''); }}
                  style={{ border: 0, background: 'transparent', color: 'var(--accent)', fontSize: 12, padding: 0 }}
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div style={{ position: 'relative' }}>
              <LockKeyhole size={16} aria-hidden="true" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
              <input
                id="auth-password"
                type="password"
                className="input"
                style={{ paddingLeft: 42 }}
                value={password}
                onChange={event => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                minLength={8}
                required
              />
            </div>
          </div>
        )}

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
          {busy
            ? 'Please wait…'
            : mode === 'signin'
            ? 'Sign in'
            : mode === 'signup'
            ? 'Create account'
            : 'Send recovery link'}
        </button>
      </form>

      {mode === 'signin' && (
        <button
          type="button"
          className="btn btn-secondary"
          style={{ width: '100%' }}
          disabled={busy || !email.includes('@')}
          onClick={() => void sendMagicLink()}
        >
          <KeyRound size={15} /> Email a sign-in link
        </button>
      )}

      {mode === 'forgot' && (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ justifySelf: 'start', paddingLeft: 0 }}
          onClick={() => { setMode('signin'); setError(''); setNotice(''); }}
        >
          <ArrowLeft size={14} /> Return to sign in
        </button>
      )}

      {notice && <p className="notice notice-ok" role="status" style={{ margin: 0 }}>{notice}</p>}
      {error && <p className="notice notice-err" role="alert" style={{ margin: 0 }}>{error}</p>}

      <p style={{ margin: 0, fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.6 }}>
        Optional membership verification is available inside your profile after registration. It is never required to listen, read Scripture, or join public fellowship.
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="auth-split">
      <div className="auth-media">
        <Image
          src="/images/sanctuary-light.jpg"
          alt="Warm golden morning light reflecting across dark charcoal stone and water"
          fill
          priority
          sizes="50vw"
        />
        <div className="auth-media-caption">
          <blockquote>“The Lord is my light and my salvation. Whom shall I fear?”</blockquote>
          <span>Psalm 27:1 · World English Bible</span>
        </div>
      </div>

      <div className="auth-pane">
        <Suspense fallback={<div className="skeleton" style={{ width: 'min(100%, 440px)', height: 420 }} />}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}