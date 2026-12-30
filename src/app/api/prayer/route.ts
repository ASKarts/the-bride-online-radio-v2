import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));

    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
    const prayerText = typeof body.request === 'string' ? body.request.trim() : '';
    const isPrivate = body.isPrivate !== false;

    if (prayerText.length < 5 || prayerText.length > 2000) {
      return NextResponse.json({ error: 'Prayer request must be between 5 and 2,000 characters.' }, { status: 400 });
    }

    const { error } = await supabase.from('prayer_requests').insert({
      user_id: user?.id || null,
      name: name || null,
      request: prayerText,
      is_private: isPrivate,
      status: 'new',
    });

    if (error) {
      return NextResponse.json({ error: 'Could not save prayer request. Check database migration.' }, { status: 500 });
    }
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Prayer request service is not configured yet.' }, { status: 503 });
  }
}
