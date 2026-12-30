'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, LogOut, ShieldCheck, UserCheck, Settings, Bell } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useTheme } from '@/components/ThemeProvider';
import { useToast } from '@/components/ToastProvider';
import { RingCheckbox } from '@/components/MotionPrimitives';

type ProfileState = {
  id: string;
  email: string;
  display_name: string;
  bio: string;
  role: string;
  membership_status: string;
  notifications_enabled: boolean;
};

export default function ProfilePage() {
  const { theme, setTheme } = useTheme();
  const { notify } = useToast();

  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [profile, setProfile] = useState<ProfileState | null>(null);

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [notifications, setNotifications] = useState(true);
  const [saving, setSaving] = useState(false);

  const [fellowship, setFellowship] = useState('');
  const [verifNote, setVerifNote] = useState('');
  const [verifBusy, setVerifBusy] = useState(false);

  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    try {
      setBookmarks(JSON.parse(window.localStorage.getItem('bride-bible-bookmarks') || '[]'));
      setHistory(JSON.parse(window.localStorage.getItem('bride-bible-history') || '[]'));
    } catch {
      // Ignore invalid local storage.
    }

    let active = true;
    (async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!active) return;
        if (!user) {
          setProfile(null);
          setLoading(false);
          return;
        }
        const { data: row } = await supabase
          .from('profiles')
          .select('display_name,bio,role,membership_status,notifications_enabled')
          .eq('id', user.id)
          .maybeSingle();

        const loaded: ProfileState = {
          id: user.id,
          email: user.email || '',
          display_name: row?.display_name || user.user_metadata?.display_name || '',
          bio: row?.bio || '',
          role: row?.role || 'member',
          membership_status: row?.membership_status || 'unverified',
          notifications_enabled: row?.notifications_enabled ?? true,
        };
        setProfile(loaded);
        setDisplayName(loaded.display_name);
        setBio(loaded.bio);
        setNotifications(loaded.notifications_enabled);
      } catch {
        setConfigured(false);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: displayName.trim() || null,
          bio: bio.trim() || null,
          notifications_enabled: notifications,
        })
        .eq('id', profile.id);
      if (error) throw error;
      setProfile(prev => (prev ? { ...prev, display_name: displayName.trim(), bio: bio.trim(), notifications_enabled: notifications } : null));
      notify('Profile settings saved.', 'ok');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update profile.', 'err');
    } finally {
      setSaving(false);
    }
  }

  async function requestVerification(event: FormEvent) {
    event.preventDefault();
    if (!profile) return;
    setVerifBusy(true);
    try {
      const supabase = createClient();
      const { error: insertErr } = await supabase.from('membership_verifications').insert({
        user_id: profile.id,
        fellowship_name: fellowship.trim(),
        note: verifNote.trim() || null,
        status: 'pending',
      });
      if (insertErr) throw insertErr;
      await supabase.from('profiles').update({ membership_status: 'pending' }).eq('id', profile.id);
      setProfile(prev => (prev ? { ...prev, membership_status: 'pending' } : null));
      setFellowship('');
      setVerifNote('');
      notify('Membership verification request submitted.', 'ok');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not submit verification request.', 'err');
    } finally {
      setVerifBusy(false);
    }
  }

  async function signOut() {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      setProfile(null);
      notify('Signed out.', 'info');
      window.location.href = '/';
    } catch {
      notify('Could not sign out right now.', 'err');
    }
  }

  const isStaff = profile && ['admin', 'editor', 'prayer_team', 'moderator'].includes(profile.role);

  return (
    <div className="app-container page-band rise-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 20, flexWrap: 'wrap', marginBottom: 32 }}>
        <div>
          <span className="eyebrow">
            <span className="eyebrow-rule" /> Account & Preferences
          </span>
          <h1 className="page-title" style={{ marginTop: 12 }}>
            Your <em>sanctuary profile.</em>
          </h1>
        </div>
        {profile && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {isStaff && (
              <Link href="/admin" className="btn btn-secondary btn-sm">
                <ShieldCheck size={14} /> Control room
              </Link>
            )}
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => void signOut()}>
              <LogOut size={14} /> Sign out
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 240, borderRadius: 20 }} />
      ) : (
        <div className="editorial-grid">
          <div className="span-7" style={{ display: 'grid', gap: 24 }}>
            {!profile ? (
              <section className="surface surface-pad" style={{ display: 'grid', gap: 14, justifyItems: 'start' }}>
                <span className="eyebrow">Not Signed In</span>
                <h2 className="section-title">Keep your place across <em>devices.</em></h2>
                <p className="lead" style={{ fontSize: 14 }}>
                  {configured
                    ? 'Sign in or register to edit your profile, participate in moderated discussions, and optionally verify church membership.'
                    : 'Supabase environment variables are not configured in this environment yet. You can still listen live, read the Bible, and save bookmarks locally.'}
                </p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
                  <Link href="/login?next=/profile" className="btn btn-primary">Sign in</Link>
                  <Link href="/login?mode=signup&next=/profile" className="btn btn-secondary">Create account</Link>
                </div>
              </section>
            ) : (
              <>
                <form onSubmit={saveProfile} className="surface surface-pad" style={{ display: 'grid', gap: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <h2 className="font-serif" style={{ fontSize: 28 }}>Profile details</h2>
                      <small style={{ color: 'var(--ink-muted)' }}>{profile.email}</small>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <span className="status-chip">{profile.role}</span>
                      <span className={`status-chip${profile.membership_status === 'verified' ? ' is-ok' : profile.membership_status === 'pending' ? ' is-warn' : ''}`}>
                        {profile.membership_status}
                      </span>
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor="profile-name">Display name</label>
                    <input
                      id="profile-name"
                      className="input"
                      value={displayName}
                      onChange={e => setDisplayName(e.target.value)}
                      maxLength={80}
                      placeholder="Your name"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="profile-bio">Short bio</label>
                    <textarea
                      id="profile-bio"
                      className="textarea"
                      value={bio}
                      onChange={e => setBio(e.target.value)}
                      maxLength={280}
                      placeholder="A brief note about yourself or your favourite Scripture…"
                    />
                  </div>

                  <RingCheckbox
                    id="profile-notifications"
                    checked={notifications}
                    onChange={setNotifications}
                    label={
                      <>
                        <Bell size={14} aria-hidden="true" /> Receive ministry announcements and broadcast updates
                      </>
                    }
                  />

                  <button type="submit" className="btn btn-primary" disabled={saving} style={{ justifySelf: 'start' }}>
                    {saving ? 'Saving…' : 'Save changes'}
                  </button>
                </form>

                <section className="surface surface-pad" style={{ display: 'grid', gap: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <UserCheck size={18} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                    <h2 className="font-serif" style={{ fontSize: 26 }}>Optional membership verification</h2>
                  </div>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)', lineHeight: 1.6 }}>
                    Verification is completely optional and never restricts ordinary registration, streaming, or Bible reading.
                  </p>

                  {profile.membership_status === 'verified' ? (
                    <div className="notice notice-ok">Your fellowship membership has been verified.</div>
                  ) : profile.membership_status === 'pending' ? (
                    <div className="notice notice-warn">Your verification request is awaiting administrator review.</div>
                  ) : (
                    <form onSubmit={requestVerification} style={{ display: 'grid', gap: 14 }}>
                      <div className="field">
                        <label htmlFor="verif-fellowship">Local fellowship or church name</label>
                        <input
                          id="verif-fellowship"
                          className="input"
                          value={fellowship}
                          onChange={e => setFellowship(e.target.value)}
                          required
                          minLength={2}
                          maxLength={120}
                          placeholder="e.g. The Bride Fellowship, Accra"
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="verif-note">Optional note</label>
                        <input
                          id="verif-note"
                          className="input"
                          value={verifNote}
                          onChange={e => setVerifNote(e.target.value)}
                          maxLength={500}
                          placeholder="Any helpful context for reviewers"
                        />
                      </div>
                      <button type="submit" className="btn btn-secondary" disabled={verifBusy} style={{ justifySelf: 'start' }}>
                        {verifBusy ? 'Submitting…' : 'Request verification'}
                      </button>
                    </form>
                  )}
                </section>
              </>
            )}
          </div>

          <aside className="span-5" style={{ display: 'grid', gap: 24, alignContent: 'start' }}>
            <section className="surface surface-pad" style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Settings size={17} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <h2 className="font-serif" style={{ fontSize: 24 }}>Appearance</h2>
              </div>
              <div className="tabs" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                <button
                  type="button"
                  className={`tab-btn${theme === 'dark' ? ' is-active' : ''}`}
                  style={{ justifyContent: 'center' }}
                  onClick={() => setTheme('dark')}
                >
                  Sanctuary Dark
                </button>
                <button
                  type="button"
                  className={`tab-btn${theme === 'light' ? ' is-active' : ''}`}
                  style={{ justifyContent: 'center' }}
                  onClick={() => setTheme('light')}
                >
                  Parchment Light
                </button>
              </div>
            </section>

            <section className="surface surface-pad" style={{ display: 'grid', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BookOpen size={17} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <h2 className="font-serif" style={{ fontSize: 24 }}>Saved Scripture</h2>
              </div>
              <div>
                <span className="field-label">Bookmarks</span>
                {bookmarks.length > 0 ? (
                  <div className="chip-list">
                    {bookmarks.map(ref => (
                      <Link key={ref} href={`/bible?book=${ref.split('.')[0]}`} className="chip-btn">
                        {ref}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>No bookmarked chapters yet.</p>
                )}
              </div>
              <div>
                <span className="field-label">Recently read</span>
                {history.length > 0 ? (
                  <div className="chip-list">
                    {history.slice(0, 6).map(ref => (
                      <Link key={ref} href={`/bible?book=${ref.split('.')[0]}`} className="chip-btn">
                        {ref}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>Your reading history will appear here.</p>
                )}
              </div>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}
