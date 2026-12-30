import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const STAFF_ROLES = ['admin', 'editor', 'prayer_team', 'moderator'];
const ALLOWED_ROLES = ['member', 'moderator', 'prayer_team', 'editor', 'admin'];

async function getAuthorizedStaff() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: 'Sign in required.' }, { status: 401 }) };
  const { data: profile } = await supabase.from('profiles').select('role,display_name').eq('id', user.id).maybeSingle();
  if (!profile || !STAFF_ROLES.includes(profile.role || '')) {
    return { error: NextResponse.json({ error: 'Insufficient permissions.' }, { status: 403 }) };
  }
  return { supabase, user, role: profile.role as string };
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthorizedStaff();
    if ('error' in auth) return auth.error;
    const { supabase, user, role } = auth;

    const body = await request.json();
    const action = typeof body.action === 'string' ? body.action : '';

    if (action === 'moderate_post') {
      if (!['admin', 'moderator'].includes(role)) {
        return NextResponse.json({ error: 'Moderator or admin role required.' }, { status: 403 });
      }
      const status = body.status;
      if (!['approved', 'rejected', 'removed'].includes(status) || typeof body.id !== 'string') {
        return NextResponse.json({ error: 'Invalid moderation payload.' }, { status: 400 });
      }
      const { error } = await supabase.from('community_posts').update({ status }).eq('id', body.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      await supabase.from('activity_logs').insert({ actor_id: user.id, action: `post.${status}`, target_type: 'community_posts', target_id: body.id });
      return NextResponse.json({ ok: true });
    }

    if (action === 'resolve_report') {
      if (!['admin', 'moderator'].includes(role)) {
        return NextResponse.json({ error: 'Moderator or admin role required.' }, { status: 403 });
      }
      const status = body.status;
      if (!['reviewed', 'dismissed'].includes(status) || typeof body.id !== 'string') {
        return NextResponse.json({ error: 'Invalid report payload.' }, { status: 400 });
      }
      const { error } = await supabase.from('post_reports').update({ status }).eq('id', body.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    if (action === 'create_announcement') {
      if (!['admin', 'editor'].includes(role)) {
        return NextResponse.json({ error: 'Editor or admin role required.' }, { status: 403 });
      }
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const content = typeof body.body === 'string' ? body.body.trim() : '';
      const category = ['Ministry', 'Broadcast', 'Community', 'Scripture'].includes(body.category) ? body.category : 'Ministry';
      if (title.length < 2 || content.length < 4) {
        return NextResponse.json({ error: 'Enter a valid title and body.' }, { status: 400 });
      }
      const { data, error } = await supabase
        .from('announcements')
        .insert({ title, body: content, category, is_pinned: Boolean(body.isPinned), created_by: user.id })
        .select('id,title,body,category,is_pinned,published_at')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      await supabase.from('activity_logs').insert({ actor_id: user.id, action: 'announcement.created', target_type: 'announcements', target_id: data.id });
      return NextResponse.json({ ok: true, announcement: data }, { status: 201 });
    }

    if (action === 'delete_announcement') {
      if (!['admin', 'editor'].includes(role)) {
        return NextResponse.json({ error: 'Editor or admin role required.' }, { status: 403 });
      }
      if (typeof body.id !== 'string') return NextResponse.json({ error: 'Missing id.' }, { status: 400 });
      const { error } = await supabase.from('announcements').delete().eq('id', body.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    if (action === 'update_prayer_status') {
      if (!['admin', 'prayer_team'].includes(role)) {
        return NextResponse.json({ error: 'Prayer team or admin role required.' }, { status: 403 });
      }
      const status = body.status;
      if (!['new', 'praying', 'answered', 'archived'].includes(status) || typeof body.id !== 'string') {
        return NextResponse.json({ error: 'Invalid prayer status.' }, { status: 400 });
      }
      const { error } = await supabase.from('prayer_requests').update({ status }).eq('id', body.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    if (action === 'review_verification') {
      if (role !== 'admin') {
        return NextResponse.json({ error: 'Administrator role required.' }, { status: 403 });
      }
      const decision = body.status;
      if (!['verified', 'declined'].includes(decision) || typeof body.id !== 'string' || typeof body.userId !== 'string') {
        return NextResponse.json({ error: 'Invalid verification decision.' }, { status: 400 });
      }
      const { error } = await supabase
        .from('membership_verifications')
        .update({ status: decision, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
        .eq('id', body.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      await supabase.from('profiles').update({ membership_status: decision }).eq('id', body.userId);
      await supabase.from('activity_logs').insert({ actor_id: user.id, action: `verification.${decision}`, target_type: 'profiles', target_id: body.userId });
      return NextResponse.json({ ok: true });
    }

    if (action === 'update_user_role') {
      if (role !== 'admin') {
        return NextResponse.json({ error: 'Only administrators may update user roles.' }, { status: 403 });
      }
      if (typeof body.userId !== 'string' || !ALLOWED_ROLES.includes(body.role)) {
        return NextResponse.json({ error: 'Invalid role update.' }, { status: 400 });
      }
      const { error } = await supabase.from('profiles').update({ role: body.role }).eq('id', body.userId);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      await supabase.from('activity_logs').insert({ actor_id: user.id, action: 'role.updated', target_type: 'profiles', target_id: body.userId, details: { role: body.role } });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Unsupported administrative action.' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Unable to complete administrative action.' }, { status: 500 });
  }
}
