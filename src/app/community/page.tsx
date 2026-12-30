'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Flag, HeartHandshake, MessageSquare, Send, ShieldCheck, Users } from 'lucide-react';
import { DEFAULT_COMMUNITY_GROUPS } from '@/lib/site-data';
import { useToast } from '@/components/ToastProvider';
import { RingCheckbox } from '@/components/MotionPrimitives';

type CommunityPost = {
  id: string;
  author_name: string;
  group_slug: string;
  title: string;
  body: string;
  status: string;
  created_at: string;
};

type CommunityGroup = {
  slug: string;
  name: string;
  description: string;
  cadence: string;
};

type Announcement = {
  id: string;
  title: string;
  body: string;
  category: string;
  published_at: string;
};

export default function CommunityPage() {
  const { notify } = useToast();
  const [tab, setTab] = useState<'discussions' | 'groups' | 'prayer' | 'announcements'>('discussions');
  const [activeGroup, setActiveGroup] = useState<string>('all');
  const [groups, setGroups] = useState<CommunityGroup[]>(DEFAULT_COMMUNITY_GROUPS);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(true);

  // Post composer
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postGroup, setPostGroup] = useState('worship-notes');
  const [postBusy, setPostBusy] = useState(false);
  const [postNotice, setPostNotice] = useState('');
  const [postError, setPostError] = useState('');

  // Report modal
  const [reportTargetId, setReportTargetId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportBusy, setReportBusy] = useState(false);

  // Prayer request form
  const [prayerName, setPrayerName] = useState('');
  const [prayerText, setPrayerText] = useState('');
  const [prayerPrivate, setPrayerPrivate] = useState(true);
  const [prayerBusy, setPrayerBusy] = useState(false);
  const [prayerNotice, setPrayerNotice] = useState('');
  const [prayerError, setPrayerError] = useState('');

  const loadCommunity = useCallback(async (groupSlug = activeGroup) => {
    setLoading(true);
    try {
      const qs = groupSlug && groupSlug !== 'all' ? `?group=${encodeURIComponent(groupSlug)}` : '';
      const [commRes, annRes] = await Promise.all([
        fetch(`/api/community${qs}`, { cache: 'no-store' }),
        fetch('/api/announcements', { cache: 'no-store' }),
      ]);
      if (commRes.ok) {
        const comm = await commRes.json();
        setConfigured(comm.configured !== false);
        if (Array.isArray(comm.groups) && comm.groups.length > 0) setGroups(comm.groups);
        setPosts(Array.isArray(comm.posts) ? comm.posts : []);
      }
      if (annRes.ok) {
        const ann = await annRes.json();
        setAnnouncements(Array.isArray(ann.announcements) ? ann.announcements : []);
      }
    } catch {
      // Fail gracefully with honest empty state.
    } finally {
      setLoading(false);
    }
  }, [activeGroup]);

  useEffect(() => {
    void loadCommunity();
    if (typeof window !== 'undefined' && window.location.hash === '#announcements') {
      setTab('announcements');
    }
  }, [loadCommunity]);

  async function submitPost(event: FormEvent) {
    event.preventDefault();
    setPostBusy(true);
    setPostError('');
    setPostNotice('');
    try {
      const res = await fetch('/api/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: postTitle, body: postBody, groupSlug: postGroup }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit your post.');
      setPostTitle('');
      setPostBody('');
      setPostNotice('Thank you. Your reflection has been submitted for moderator review.');
      notify('Post submitted for review.', 'ok');
      void loadCommunity();
    } catch (err) {
      setPostError(err instanceof Error ? err.message : 'Unable to submit discussion.');
    } finally {
      setPostBusy(false);
    }
  }

  async function submitReport(event: FormEvent) {
    event.preventDefault();
    if (!reportTargetId) return;
    setReportBusy(true);
    try {
      const res = await fetch('/api/community/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId: reportTargetId, reason: reportReason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit report.');
      notify('Report received for moderator review.', 'ok');
      setReportTargetId(null);
      setReportReason('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to submit report.', 'err');
    } finally {
      setReportBusy(false);
    }
  }

  async function submitPrayer(event: FormEvent) {
    event.preventDefault();
    setPrayerBusy(true);
    setPrayerError('');
    setPrayerNotice('');
    try {
      const res = await fetch('/api/prayer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: prayerName, request: prayerText, isPrivate: prayerPrivate }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send prayer request.');
      setPrayerName('');
      setPrayerText('');
      setPrayerNotice('Your request has been received by our prayer team.');
      notify('Prayer request sent.', 'ok');
    } catch (err) {
      setPrayerError(err instanceof Error ? err.message : 'Unable to submit prayer request.');
    } finally {
      setPrayerBusy(false);
    }
  }

  return (
    <div className="app-container page-band rise-in">
      <div style={{ marginBottom: 28 }}>
        <span className="eyebrow">
          <span className="eyebrow-rule" /> Moderated Fellowship
        </span>
        <h1 className="page-title" style={{ marginTop: 12 }}>
          More than a radio. <em>A place to belong.</em>
        </h1>
        <p className="lead" style={{ marginTop: 12 }}>
          Gather in Scripture study circles, submit reflections reviewed by moderators, lift up prayer needs, and read ministry announcements.
        </p>
      </div>

      <div className="bible-banner" style={{ minHeight: 260 }}>
        <Image
          src="/images/community-gathering.jpg"
          alt="Diverse small group of believers gathered around a wooden table for fellowship"
          fill
          sizes="(max-width: 1240px) 100vw, 1200px"
        />
        <div className="bible-banner-body">
          <span className="eyebrow" style={{ color: '#dab878' }}>
            <ShieldCheck size={13} aria-hidden="true" /> Safe, Moderated Space
          </span>
          <blockquote>“Where two or three are gathered together in my name, there I am in the middle of them.”</blockquote>
          <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(245,242,236,0.78)' }}>
            Matthew 18:20 · World English Bible
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 28 }}>
        <div className="tabs" role="tablist" aria-label="Community sections">
          <button type="button" role="tab" aria-selected={tab === 'discussions'} className={`tab-btn${tab === 'discussions' ? ' is-active' : ''}`} onClick={() => setTab('discussions')}>
            <MessageSquare size={14} /> Discussions
          </button>
          <button type="button" role="tab" aria-selected={tab === 'groups'} className={`tab-btn${tab === 'groups' ? ' is-active' : ''}`} onClick={() => setTab('groups')}>
            <Users size={14} /> Groups
          </button>
          <button type="button" role="tab" aria-selected={tab === 'prayer'} className={`tab-btn${tab === 'prayer' ? ' is-active' : ''}`} onClick={() => setTab('prayer')}>
            <HeartHandshake size={14} /> Prayer
          </button>
          <button type="button" role="tab" aria-selected={tab === 'announcements'} className={`tab-btn${tab === 'announcements' ? ' is-active' : ''}`} onClick={() => setTab('announcements')}>
            Announcements
          </button>
        </div>

        <Link href="/login?next=/community" className="btn btn-secondary btn-sm">
          Sign in to participate
        </Link>
      </div>

      {!configured && (
        <div className="notice notice-warn" style={{ marginBottom: 24 }}>
          Community persistence requires Supabase credentials (<code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>) and applying <code>supabase/schema.sql</code>.
        </div>
      )}

      {tab === 'discussions' && (
        <div className="editorial-grid">
          <div className="span-7" style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`chip-btn${activeGroup === 'all' ? ' is-active' : ''}`}
                style={activeGroup === 'all' ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : undefined}
                onClick={() => { setActiveGroup('all'); void loadCommunity('all'); }}
              >
                All groups
              </button>
              {groups.map(group => (
                <button
                  key={group.slug}
                  type="button"
                  className="chip-btn"
                  style={activeGroup === group.slug ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : undefined}
                  onClick={() => { setActiveGroup(group.slug); void loadCommunity(group.slug); }}
                >
                  {group.name}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="surface surface-pad" style={{ display: 'grid', gap: 12 }}>
                <div className="skeleton" style={{ height: 20, width: '60%' }} />
                <div className="skeleton" style={{ height: 14, width: '92%' }} />
                <div className="skeleton" style={{ height: 14, width: '80%' }} />
              </div>
            ) : posts.length > 0 ? (
              <div className="surface" style={{ paddingInline: 24 }}>
                {posts.map(post => (
                  <article key={post.id} className="data-row" style={{ flexDirection: 'column', gap: 10 }}>
                    <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{post.author_name}</span>
                        <span className="status-chip">{groups.find(g => g.slug === post.group_slug)?.name || post.group_slug}</span>
                        {post.status === 'pending' && <span className="status-chip is-warn">Pending review</span>}
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setReportTargetId(post.id)}
                        aria-label={`Report post: ${post.title}`}
                      >
                        <Flag size={13} /> Report
                      </button>
                    </div>
                    <h3 className="font-serif" style={{ fontSize: 24, lineHeight: 1.15 }}>{post.title}</h3>
                    <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-secondary)', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                      {post.body}
                    </p>
                    <small style={{ color: 'var(--ink-muted)', fontSize: 12 }}>
                      {new Date(post.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </small>
                  </article>
                ))}
              </div>
            ) : (
              <div className="surface surface-pad" style={{ textAlign: 'center', paddingBlock: 48 }}>
                <MessageSquare size={26} style={{ color: 'var(--accent)', margin: '0 auto 12px' }} aria-hidden="true" />
                <h2 className="font-serif" style={{ fontSize: 26 }}>No published discussions yet</h2>
                <p style={{ margin: '8px auto 0', maxWidth: 420, fontSize: 13, color: 'var(--ink-muted)' }}>
                  Every submission is thoughtfully reviewed by moderators before appearing publicly. Share the first reflection when you sign in.
                </p>
              </div>
            )}
          </div>

          <aside className="span-5">
            <form onSubmit={submitPost} className="surface surface-pad" style={{ display: 'grid', gap: 16 }}>
              <div>
                <span className="eyebrow">Share a Reflection</span>
                <h2 className="font-serif" style={{ fontSize: 28, marginTop: 8 }}>Start a conversation</h2>
                <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
                  Posts require sign-in and enter the moderation queue before publication.
                </p>
              </div>

              <div className="field">
                <label htmlFor="post-group">Group</label>
                <select id="post-group" className="select" value={postGroup} onChange={e => setPostGroup(e.target.value)}>
                  {groups.map(group => (
                    <option key={group.slug} value={group.slug}>{group.name}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="post-title">Title</label>
                <input
                  id="post-title"
                  className="input"
                  value={postTitle}
                  onChange={e => setPostTitle(e.target.value)}
                  placeholder="e.g. A thought from Psalm 28"
                  minLength={3}
                  maxLength={140}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="post-body">Message</label>
                <textarea
                  id="post-body"
                  className="textarea"
                  value={postBody}
                  onChange={e => setPostBody(e.target.value)}
                  placeholder="Write an encouraging thought, reflection, or study question…"
                  minLength={5}
                  maxLength={2500}
                  required
                />
              </div>

              {postNotice && <p className="notice notice-ok" role="status" style={{ margin: 0 }}>{postNotice}</p>}
              {postError && <p className="notice notice-err" role="alert" style={{ margin: 0 }}>{postError}</p>}

              <button type="submit" className="btn btn-primary" disabled={postBusy}>
                <Send size={14} /> {postBusy ? 'Submitting…' : 'Submit for review'}
              </button>
            </form>
          </aside>
        </div>
      )}

      {tab === 'groups' && (
        <div className="editorial-list">
          {groups.map((group, idx) => (
            <div key={group.slug} className="editorial-row">
              <div className="editorial-row-time">0{idx + 1} · {group.cadence}</div>
              <div>
                <h2 className="editorial-row-title">{group.name}</h2>
                <p className="editorial-row-summary">{group.description}</p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setActiveGroup(group.slug);
                  setPostGroup(group.slug);
                  setTab('discussions');
                  void loadCommunity(group.slug);
                }}
              >
                View discussions
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'prayer' && (
        <div className="editorial-grid">
          <div className="span-5 surface surface-pad" style={{ display: 'grid', alignContent: 'space-between', gap: 24 }}>
            <div>
              <span className="eyebrow">Intercession & Care</span>
              <h2 className="section-title" style={{ marginTop: 12 }}>
                We stand with you in <em>prayer.</em>
              </h2>
              <p className="lead" style={{ fontSize: 14, marginTop: 12 }}>
                Requests are restricted exclusively to authorized administrators and prayer-team members through database Row Level Security.
              </p>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.6 }}>
              For urgent safety, medical, or crisis situations, please contact your local emergency services or a trusted pastor immediately.
            </p>
          </div>

          <form onSubmit={submitPrayer} className="span-7 surface surface-pad" style={{ display: 'grid', gap: 16 }}>
            <div className="field">
              <label htmlFor="prayer-name">Your name (optional)</label>
              <input
                id="prayer-name"
                className="input"
                value={prayerName}
                onChange={e => setPrayerName(e.target.value)}
                placeholder="Leave blank to submit anonymously"
                maxLength={80}
              />
            </div>

            <div className="field">
              <label htmlFor="prayer-request">Prayer request</label>
              <textarea
                id="prayer-request"
                className="textarea"
                style={{ minHeight: 140 }}
                value={prayerText}
                onChange={e => setPrayerText(e.target.value)}
                placeholder="Share what we can lift up in prayer…"
                minLength={5}
                maxLength={2000}
                required
              />
              <small style={{ color: 'var(--ink-muted)', fontSize: 11, textAlign: 'right' }}>
                {prayerText.length} / 2000
              </small>
            </div>

            <RingCheckbox
              id="prayer-private"
              checked={prayerPrivate}
              onChange={setPrayerPrivate}
              label="Keep this request confidential to the prayer team only"
              description="Restricted through database Row Level Security."
            />

            {prayerNotice && <p className="notice notice-ok" role="status" style={{ margin: 0 }}>{prayerNotice}</p>}
            {prayerError && <p className="notice notice-err" role="alert" style={{ margin: 0 }}>{prayerError}</p>}

            <button type="submit" className="btn btn-primary" disabled={prayerBusy} style={{ justifySelf: 'start' }}>
              <HeartHandshake size={15} /> {prayerBusy ? 'Sending…' : 'Send prayer request'}
            </button>
          </form>
        </div>
      )}

      {tab === 'announcements' && (
        <div id="announcements">
          {announcements.length > 0 ? (
            <div className="editorial-list">
              {announcements.map(item => (
                <article key={item.id} className="editorial-row">
                  <div className="editorial-row-time">
                    {new Date(item.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>
                  <div>
                    <h2 className="editorial-row-title">{item.title}</h2>
                    <p className="editorial-row-summary">{item.body}</p>
                  </div>
                  <span className="status-chip">{item.category}</span>
                </article>
              ))}
            </div>
          ) : (
            <div className="surface surface-pad" style={{ textAlign: 'center', paddingBlock: 48 }}>
              <h2 className="font-serif" style={{ fontSize: 26 }}>No ministry announcements right now</h2>
              <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
                Broadcast updates and fellowship notices published by staff will appear here.
              </p>
            </div>
          )}
        </div>
      )}

      {reportTargetId && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Report community post"
          onClick={event => {
            if (event.target === event.currentTarget) setReportTargetId(null);
          }}
        >
          <form onSubmit={submitReport} className="command-dialog surface-pad genie-modal" style={{ display: 'grid', gap: 16 }}>
            <h2 className="font-serif" style={{ fontSize: 26 }}>Report content</h2>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)' }}>
              Let our moderators know why this post should be reviewed. Requires sign-in.
            </p>
            <div className="field">
              <label htmlFor="report-reason">Reason</label>
              <textarea
                id="report-reason"
                className="textarea"
                value={reportReason}
                onChange={e => setReportReason(e.target.value)}
                minLength={4}
                maxLength={400}
                required
                placeholder="Describe the concern briefly…"
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReportTargetId(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-danger btn-sm" disabled={reportBusy}>
                {reportBusy ? 'Submitting…' : 'Submit report'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
