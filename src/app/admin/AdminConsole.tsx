'use client';

import { FormEvent, useState } from 'react';
import { Bell, Flag, HeartHandshake, MessageSquare, Radio, UserCheck, Users } from 'lucide-react';
import BroadcastSettings from './BroadcastSettings';
import HoldToConfirm from '@/components/HoldToConfirm';
import { useToast } from '@/components/ToastProvider';
import { RingCheckbox } from '@/components/MotionPrimitives';

export type AdminProps = {
  role: string;
  initialPosts: { id: string; author_name: string; group_slug: string; title: string; body: string; status: string; created_at: string }[];
  initialReports: { id: string; post_id: string; reason: string; status: string; created_at: string }[];
  initialAnnouncements: { id: string; title: string; body: string; category: string; is_pinned: boolean; published_at: string }[];
  initialPrayers: { id: string; name: string | null; request: string; is_private: boolean; status: string; created_at: string }[];
  initialVerifications: { id: string; user_id: string; fellowship_name: string; note: string | null; status: string; created_at: string }[];
  initialUsers: { id: string; display_name: string | null; role: string; membership_status: string; created_at: string }[];
};

type AdminTab = 'broadcast' | 'moderation' | 'reports' | 'announcements' | 'prayer' | 'verification' | 'users';

export default function AdminConsole(props: AdminProps) {
  const { notify } = useToast();
  const isAdmin = props.role === 'admin';
  const canModerate = ['admin', 'moderator'].includes(props.role);
  const canEdit = ['admin', 'editor'].includes(props.role);
  const canPray = ['admin', 'prayer_team'].includes(props.role);

  const defaultTab: AdminTab = isAdmin
    ? 'broadcast'
    : canModerate
    ? 'moderation'
    : canEdit
    ? 'announcements'
    : 'prayer';

  const [tab, setTab] = useState<AdminTab>(defaultTab);
  const [posts, setPosts] = useState(props.initialPosts);
  const [reports, setReports] = useState(props.initialReports);
  const [announcements, setAnnouncements] = useState(props.initialAnnouncements);
  const [prayers, setPrayers] = useState(props.initialPrayers);
  const [verifications, setVerifications] = useState(props.initialVerifications);
  const [users, setUsers] = useState(props.initialUsers);

  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annCategory, setAnnCategory] = useState('Ministry');
  const [annPinned, setAnnPinned] = useState(false);
  const [busy, setBusy] = useState(false);

  async function callManage(payload: Record<string, unknown>) {
    const res = await fetch('/api/admin/manage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Action failed.');
    return data;
  }

  async function handleModerate(id: string, status: 'approved' | 'rejected' | 'removed') {
    try {
      await callManage({ action: 'moderate_post', id, status });
      setPosts(items => items.map(item => (item.id === id ? { ...item, status } : item)));
      notify(`Post marked ${status}.`, 'ok');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Unable to moderate post.', 'err');
    }
  }

  async function handleResolveReport(id: string, status: 'reviewed' | 'dismissed') {
    try {
      await callManage({ action: 'resolve_report', id, status });
      setReports(items => items.map(item => (item.id === id ? { ...item, status } : item)));
      notify(`Report ${status}.`, 'ok');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Unable to resolve report.', 'err');
    }
  }

  async function handleCreateAnnouncement(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const data = await callManage({
        action: 'create_announcement',
        title: annTitle,
        body: annBody,
        category: annCategory,
        isPinned: annPinned,
      });
      if (data.announcement) setAnnouncements(items => [data.announcement, ...items]);
      setAnnTitle('');
      setAnnBody('');
      setAnnPinned(false);
      notify('Announcement published.', 'ok');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Unable to publish announcement.', 'err');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteAnnouncement(id: string) {
    try {
      await callManage({ action: 'delete_announcement', id });
      setAnnouncements(items => items.filter(item => item.id !== id));
      notify('Announcement deleted.', 'ok');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Unable to delete announcement.', 'err');
    }
  }

  async function handlePrayerStatus(id: string, status: 'new' | 'praying' | 'answered' | 'archived') {
    try {
      await callManage({ action: 'update_prayer_status', id, status });
      setPrayers(items => items.map(item => (item.id === id ? { ...item, status } : item)));
      notify(`Prayer request updated to ${status}.`, 'ok');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Unable to update prayer request.', 'err');
    }
  }

  async function handleVerification(id: string, userId: string, status: 'verified' | 'declined') {
    try {
      await callManage({ action: 'review_verification', id, userId, status });
      setVerifications(items => items.map(item => (item.id === id ? { ...item, status } : item)));
      setUsers(items => items.map(item => (item.id === userId ? { ...item, membership_status: status } : item)));
      notify(`Membership ${status}.`, 'ok');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Unable to review verification.', 'err');
    }
  }

  async function handleRoleChange(userId: string, role: string) {
    try {
      await callManage({ action: 'update_user_role', userId, role });
      setUsers(items => items.map(item => (item.id === userId ? { ...item, role } : item)));
      notify('Role updated.', 'ok');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Unable to update role.', 'err');
    }
  }

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      <div className="tabs" role="tablist" aria-label="Control room modules">
        {isAdmin && (
          <button type="button" role="tab" aria-selected={tab === 'broadcast'} className={`tab-btn${tab === 'broadcast' ? ' is-active' : ''}`} onClick={() => setTab('broadcast')}>
            <Radio size={14} /> Broadcast
          </button>
        )}
        {canModerate && (
          <button type="button" role="tab" aria-selected={tab === 'moderation'} className={`tab-btn${tab === 'moderation' ? ' is-active' : ''}`} onClick={() => setTab('moderation')}>
            <MessageSquare size={14} /> Moderation
          </button>
        )}
        {canModerate && (
          <button type="button" role="tab" aria-selected={tab === 'reports'} className={`tab-btn${tab === 'reports' ? ' is-active' : ''}`} onClick={() => setTab('reports')}>
            <Flag size={14} /> Reports
          </button>
        )}
        {canEdit && (
          <button type="button" role="tab" aria-selected={tab === 'announcements'} className={`tab-btn${tab === 'announcements' ? ' is-active' : ''}`} onClick={() => setTab('announcements')}>
            <Bell size={14} /> Announcements
          </button>
        )}
        {canPray && (
          <button type="button" role="tab" aria-selected={tab === 'prayer'} className={`tab-btn${tab === 'prayer' ? ' is-active' : ''}`} onClick={() => setTab('prayer')}>
            <HeartHandshake size={14} /> Prayer
          </button>
        )}
        {isAdmin && (
          <button type="button" role="tab" aria-selected={tab === 'verification'} className={`tab-btn${tab === 'verification' ? ' is-active' : ''}`} onClick={() => setTab('verification')}>
            <UserCheck size={14} /> Verification
          </button>
        )}
        {isAdmin && (
          <button type="button" role="tab" aria-selected={tab === 'users'} className={`tab-btn${tab === 'users' ? ' is-active' : ''}`} onClick={() => setTab('users')}>
            <Users size={14} /> Users & Roles
          </button>
        )}
      </div>

      {tab === 'broadcast' && isAdmin && <BroadcastSettings />}

      {tab === 'moderation' && canModerate && (
        <section className="surface surface-pad">
          <h2 className="font-serif" style={{ fontSize: 28, marginBottom: 16 }}>Community moderation queue</h2>
          {posts.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: 13 }}>No community posts found yet.</p>
          ) : (
            posts.map(post => (
              <div key={post.id} className="data-row" style={{ flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 240 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong>{post.title}</strong>
                    <span className={`status-chip${post.status === 'approved' ? ' is-ok' : post.status === 'pending' ? ' is-warn' : ''}`}>
                      {post.status}
                    </span>
                  </div>
                  <p style={{ margin: '6px 0', fontSize: 13, color: 'var(--ink-secondary)' }}>{post.body}</p>
                  <small style={{ color: 'var(--ink-muted)' }}>{post.author_name} · {post.group_slug}</small>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => void handleModerate(post.id, 'approved')}>Approve</button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleModerate(post.id, 'rejected')}>Reject</button>
                  <HoldToConfirm label="Remove" onConfirm={() => void handleModerate(post.id, 'removed')} />
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {tab === 'reports' && canModerate && (
        <section className="surface surface-pad">
          <h2 className="font-serif" style={{ fontSize: 28, marginBottom: 16 }}>Reported posts</h2>
          {reports.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: 13 }}>No open reports right now.</p>
          ) : (
            reports.map(report => (
              <div key={report.id} className="data-row" style={{ flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <span className={`status-chip${report.status === 'open' ? ' is-warn' : ' is-ok'}`}>{report.status}</span>
                  <p style={{ margin: '8px 0 4px', fontSize: 13 }}>{report.reason}</p>
                  <small style={{ color: 'var(--ink-muted)' }}>Post ID: {report.post_id}</small>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleResolveReport(report.id, 'reviewed')}>Mark reviewed</button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleResolveReport(report.id, 'dismissed')}>Dismiss</button>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {tab === 'announcements' && canEdit && (
        <div className="editorial-grid">
          <form onSubmit={handleCreateAnnouncement} className="span-5 surface surface-pad" style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
            <h2 className="font-serif" style={{ fontSize: 26 }}>Publish announcement</h2>
            <div className="field">
              <label htmlFor="ann-title">Title</label>
              <input id="ann-title" className="input" value={annTitle} onChange={e => setAnnTitle(e.target.value)} required minLength={2} maxLength={120} />
            </div>
            <div className="field">
              <label htmlFor="ann-category">Category</label>
              <select id="ann-category" className="select" value={annCategory} onChange={e => setAnnCategory(e.target.value)}>
                <option value="Ministry">Ministry</option>
                <option value="Broadcast">Broadcast</option>
                <option value="Community">Community</option>
                <option value="Scripture">Scripture</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="ann-body">Body</label>
              <textarea id="ann-body" className="textarea" value={annBody} onChange={e => setAnnBody(e.target.value)} required minLength={4} maxLength={1000} />
            </div>
            <RingCheckbox
              id="ann-pinned"
              checked={annPinned}
              onChange={setAnnPinned}
              label="Pin to top"
            />
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Publishing…' : 'Publish'}
            </button>
          </form>

          <section className="span-7 surface surface-pad">
            <h2 className="font-serif" style={{ fontSize: 26, marginBottom: 12 }}>Published notices</h2>
            {announcements.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: 13 }}>No announcements published yet.</p>
            ) : (
              announcements.map(item => (
                <div key={item.id} className="data-row">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong>{item.title}</strong>
                      <span className="status-chip">{item.category}</span>
                    </div>
                    <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--ink-secondary)' }}>{item.body}</p>
                  </div>
                  <HoldToConfirm label="Delete" onConfirm={() => void handleDeleteAnnouncement(item.id)} />
                </div>
              ))
            )}
          </section>
        </div>
      )}

      {tab === 'prayer' && canPray && (
        <section className="surface surface-pad">
          <h2 className="font-serif" style={{ fontSize: 28, marginBottom: 16 }}>Prayer requests</h2>
          {prayers.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: 13 }}>No prayer requests recorded yet.</p>
          ) : (
            prayers.map(item => (
              <div key={item.id} className="data-row" style={{ flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 240 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong>{item.name || 'Anonymous'}</strong>
                    <span className={`status-chip${item.status === 'new' ? ' is-warn' : item.status === 'answered' ? ' is-ok' : ''}`}>
                      {item.status}
                    </span>
                    {item.is_private && <span className="status-chip">Confidential</span>}
                  </div>
                  <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--ink-secondary)', whiteSpace: 'pre-wrap' }}>{item.request}</p>
                </div>
                <select
                  className="select"
                  style={{ width: 150 }}
                  value={item.status}
                  aria-label="Update prayer request status"
                  onChange={e => void handlePrayerStatus(item.id, e.target.value as 'new' | 'praying' | 'answered' | 'archived')}
                >
                  <option value="new">New</option>
                  <option value="praying">Praying</option>
                  <option value="answered">Answered</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            ))
          )}
        </section>
      )}

      {tab === 'verification' && isAdmin && (
        <section className="surface surface-pad">
          <h2 className="font-serif" style={{ fontSize: 28, marginBottom: 16 }}>Membership verification queue</h2>
          {verifications.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: 13 }}>No membership verification requests right now.</p>
          ) : (
            verifications.map(item => (
              <div key={item.id} className="data-row" style={{ flexWrap: 'wrap' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong>{item.fellowship_name}</strong>
                    <span className={`status-chip${item.status === 'verified' ? ' is-ok' : item.status === 'pending' ? ' is-warn' : ''}`}>
                      {item.status}
                    </span>
                  </div>
                  {item.note && <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--ink-secondary)' }}>{item.note}</p>}
                  <small style={{ color: 'var(--ink-muted)' }}>User ID: {item.user_id}</small>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => void handleVerification(item.id, item.user_id, 'verified')}>Verify</button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleVerification(item.id, item.user_id, 'declined')}>Decline</button>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {tab === 'users' && isAdmin && (
        <section className="surface surface-pad">
          <h2 className="font-serif" style={{ fontSize: 28, marginBottom: 16 }}>Registered profiles & roles</h2>
          {users.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: 13 }}>No profiles loaded.</p>
          ) : (
            users.map(user => (
              <div key={user.id} className="data-row" style={{ flexWrap: 'wrap' }}>
                <div>
                  <strong>{user.display_name || 'Unnamed Member'}</strong>
                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <span className="status-chip">{user.membership_status}</span>
                    <small style={{ color: 'var(--ink-muted)' }}>{user.id.slice(0, 8)}…</small>
                  </div>
                </div>
                <select
                  className="select"
                  style={{ width: 170 }}
                  value={user.role}
                  aria-label={`Role for ${user.display_name || user.id}`}
                  onChange={e => void handleRoleChange(user.id, e.target.value)}
                >
                  <option value="member">member</option>
                  <option value="moderator">moderator</option>
                  <option value="prayer_team">prayer_team</option>
                  <option value="editor">editor</option>
                  <option value="admin">admin</option>
                </select>
              </div>
            ))
          )}
        </section>
      )}
    </div>
  );
}
