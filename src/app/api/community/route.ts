import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { DEFAULT_COMMUNITY_GROUPS } from '@/lib/site-data';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const group = request.nextUrl.searchParams.get('group')?.trim() || '';
  try {
    const supabase = await createClient();
    const [{ data: groups }, postQuery] = await Promise.all([
      supabase.from('community_groups').select('slug,name,description,cadence').eq('is_active', true).order('name'),
      (() => {
        let q = supabase
          .from('community_posts')
          .select('id,author_name,group_slug,title,body,status,created_at')
          .order('created_at', { ascending: false })
          .limit(40);
        if (group && group !== 'all') q = q.eq('group_slug', group);
        return q;
      })(),
    ]);
    const { data: posts } = postQuery;
    return NextResponse.json({
      configured: true,
      groups: Array.isArray(groups) && groups.length > 0 ? groups : DEFAULT_COMMUNITY_GROUPS,
      posts: Array.isArray(posts) ? posts : [],
    });
  } catch {
    return NextResponse.json({
      configured: false,
      groups: DEFAULT_COMMUNITY_GROUPS,
      posts: [],
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Please sign in before posting to the community.' }, { status: 401 });
    }

    const body = await request.json();
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const content = typeof body.body === 'string' ? body.body.trim() : '';
    const groupSlug = typeof body.groupSlug === 'string' ? body.groupSlug.trim() : 'worship-notes';

    if (title.length < 3 || title.length > 140) {
      return NextResponse.json({ error: 'Title must be between 3 and 140 characters.' }, { status: 400 });
    }
    if (content.length < 5 || content.length > 2500) {
      return NextResponse.json({ error: 'Message must be between 5 and 2,500 characters.' }, { status: 400 });
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('display_name')
      .eq('id', user.id)
      .maybeSingle();

    const authorName = profile?.display_name?.trim() || user.user_metadata?.display_name || 'Community Member';

    const { data, error } = await supabase
      .from('community_posts')
      .insert({
        author_id: user.id,
        author_name: authorName.slice(0, 80),
        group_slug: groupSlug,
        title,
        body: content,
        status: 'pending',
      })
      .select('id,status')
      .single();

    if (error) {
      return NextResponse.json({ error: 'Could not save your post. Ensure the database schema is up to date.' }, { status: 500 });
    }
    return NextResponse.json({ ok: true, post: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to submit post. Please check Supabase configuration.' }, { status: 503 });
  }
}
