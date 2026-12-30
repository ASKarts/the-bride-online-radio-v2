import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Sign in required to report community content.' }, { status: 401 });
    }

    const body = await request.json();
    const postId = typeof body.postId === 'string' ? body.postId.trim() : '';
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';

    if (!postId || reason.length < 4 || reason.length > 400) {
      return NextResponse.json({ error: 'Please provide a brief reason (4–400 characters).' }, { status: 400 });
    }

    const { error } = await supabase.from('post_reports').insert({
      post_id: postId,
      reporter_id: user.id,
      reason,
      status: 'open',
    });

    if (error) {
      return NextResponse.json({ error: 'Could not record report.' }, { status: 500 });
    }
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Reporting service is not configured yet.' }, { status: 503 });
  }
}
