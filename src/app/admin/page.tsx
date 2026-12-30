import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import AdminConsole from './AdminConsole';
import { Odometer } from '@/components/MotionPrimitives';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  let supabase;
  try {
    supabase = await createClient();
  } catch {
    redirect('/login?next=/admin');
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login?next=/admin');

  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name,role')
    .eq('id', user.id)
    .maybeSingle();

  const role = profile?.role || '';
  if (!['admin', 'editor', 'prayer_team', 'moderator'].includes(role)) {
    redirect('/');
  }

  const [
    eventsCount,
    prayersCount,
    postsCount,
    profilesCount,
    postsRes,
    reportsRes,
    announcementsRes,
    prayersRes,
    verificationsRes,
    usersRes,
  ] = await Promise.all([
    supabase.from('ministry_events').select('id', { count: 'exact', head: true }),
    supabase.from('prayer_requests').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    supabase.from('community_posts').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    role === 'admin' ? supabase.from('profiles').select('id', { count: 'exact', head: true }) : Promise.resolve({ count: null }),
    ['admin', 'moderator'].includes(role)
      ? supabase.from('community_posts').select('id,author_name,group_slug,title,body,status,created_at').order('created_at', { ascending: false }).limit(30)
      : Promise.resolve({ data: [] }),
    ['admin', 'moderator'].includes(role)
      ? supabase.from('post_reports').select('id,post_id,reason,status,created_at').order('created_at', { ascending: false }).limit(30)
      : Promise.resolve({ data: [] }),
    ['admin', 'editor'].includes(role)
      ? supabase.from('announcements').select('id,title,body,category,is_pinned,published_at').order('published_at', { ascending: false }).limit(30)
      : Promise.resolve({ data: [] }),
    ['admin', 'prayer_team'].includes(role)
      ? supabase.from('prayer_requests').select('id,name,request,is_private,status,created_at').order('created_at', { ascending: false }).limit(30)
      : Promise.resolve({ data: [] }),
    role === 'admin'
      ? supabase.from('membership_verifications').select('id,user_id,fellowship_name,note,status,created_at').order('created_at', { ascending: false }).limit(30)
      : Promise.resolve({ data: [] }),
    role === 'admin'
      ? supabase.from('profiles').select('id,display_name,role,membership_status,created_at').order('created_at', { ascending: false }).limit(50)
      : Promise.resolve({ data: [] }),
  ]);

  const stats = [
    { label: 'Ministry events', value: eventsCount.count ?? '—', note: 'Published programmes' },
    { label: 'New prayer requests', value: prayersCount.count ?? '—', note: 'Prayer-team queue' },
    { label: 'Posts awaiting review', value: postsCount.count ?? '—', note: 'Moderation queue' },
    { label: 'Registered profiles', value: role === 'admin' ? (profilesCount.count ?? '—') : '—', note: 'Admin access only' },
  ];

  return (
    <div className="app-container page-band rise-in">
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 20, flexWrap: 'wrap', marginBottom: 32 }}>
        <div>
          <span className="eyebrow">
            <ShieldCheck size={14} aria-hidden="true" /> Ministry Control Room
          </span>
          <h1 className="page-title" style={{ marginTop: 12 }}>
            Administration.
          </h1>
          <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
            Signed in as {profile?.display_name || user.email} · Role: <strong style={{ color: 'var(--accent)' }}>{role}</strong>
          </p>
        </div>
        <Link href="/" className="btn btn-secondary btn-sm">
          <ArrowLeft size={14} /> Return to sanctuary
        </Link>
      </header>

      <section className="stats-strip" style={{ marginBottom: 32 }} aria-label="Overview metrics">
        {stats.map(stat => (
          <div key={stat.label} className="stat-cell">
            <div className="stat-value">
              {typeof stat.value === 'number' ? <Odometer value={stat.value} /> : stat.value}
            </div>
            <div className="stat-label">{stat.label}</div>
            <div className="stat-note">{stat.note}</div>
          </div>
        ))}
      </section>

      <AdminConsole
        role={role}
        initialPosts={postsRes.data || []}
        initialReports={reportsRes.data || []}
        initialAnnouncements={announcementsRes.data || []}
        initialPrayers={prayersRes.data || []}
        initialVerifications={verificationsRes.data || []}
        initialUsers={usersRes.data || []}
      />
    </div>
  );
}