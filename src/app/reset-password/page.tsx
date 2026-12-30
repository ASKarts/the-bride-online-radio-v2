'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, LockKeyhole } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function handleReset(event: FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setNotice('Your password has been updated. You can continue to your profile.');
      setPassword('');
      setConfirm('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to update password. Request a fresh reset link.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-container page-band" style={{ display: 'grid', placeItems: 'center', minHeight: '70vh' }}>
      <div className="surface surface-pad rise-in" style={{ width: 'min(100%, 460px)', display: 'grid', gap: 20 }}>
        <div>
          <span className="eyebrow">Account Recovery</span>
          <h1 className="section-title" style={{ marginTop: 10 }}>
            Choose a new <em>password.</em>
          </h1>
        </div>

        <form onSubmit={handleReset} style={{ display: 'grid', gap: 16 }}>
          <div className="field">
            <label htmlFor="new-password">New password</label>
            <div style={{ position: 'relative' }}>
              <LockKeyhole size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} aria-hidden="true" />
              <input
                id="new-password"
                type="password"
                className="input"
                style={{ paddingLeft: 42 }}
                value={password}
                onChange={e => setPassword(e.target.value)}
                minLength={8}
                required
                autoComplete="new-password"
                placeholder="At least 8 characters"
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="confirm-password">Confirm password</label>
            <input
              id="confirm-password"
              type="password"
              className="input"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              minLength={8}
              required
              autoComplete="new-password"
              placeholder="Re-enter your password"
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Updating…' : 'Update password'}
          </button>
        </form>

        {notice && <p className="notice notice-ok" role="status" style={{ margin: 0 }}>{notice}</p>}
        {error && <p className="notice notice-err" role="alert" style={{ margin: 0 }}>{error}</p>}

        <Link href="/profile" className="btn btn-ghost btn-sm" style={{ justifySelf: 'start', paddingLeft: 0 }}>
          <ArrowLeft size={14} /> Go to profile
        </Link>
      </div>
    </div>
  );
}
