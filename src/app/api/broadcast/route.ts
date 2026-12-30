import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const DEFAULTS = {
  streamUrl: '',
  displayName: 'In His Presence',
  isLive: false,
  currentProgramme: 'Continuous Worship & Word',
  hostName: 'The Bride Studio',
  description: 'Uninterrupted worship, Scripture encouragement, and quiet stillness.',
};

export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('broadcast_settings')
      .select('display_name,stream_url,is_live,current_programme,host_name,description')
      .eq('id', true)
      .maybeSingle();
    if (error || !data) {
      return NextResponse.json(DEFAULTS, { headers: { 'Cache-Control': 'no-store' } });
    }
    return NextResponse.json(
      {
        streamUrl: data.stream_url || '',
        displayName: data.display_name || DEFAULTS.displayName,
        isLive: Boolean(data.is_live),
        currentProgramme: data.current_programme || DEFAULTS.currentProgramme,
        hostName: data.host_name || DEFAULTS.hostName,
        description: data.description || DEFAULTS.description,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(DEFAULTS, { headers: { 'Cache-Control': 'no-store' } });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });

    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
    if (profile?.role !== 'admin') {
      return NextResponse.json({ error: 'Only an administrator can change the radio broadcast settings.' }, { status: 403 });
    }

    const body = await request.json();
    const streamUrl = typeof body.streamUrl === 'string' ? body.streamUrl.trim() : '';
    const isLive = Boolean(body.isLive);
    const currentProgramme = typeof body.currentProgramme === 'string' ? body.currentProgramme.trim().slice(0, 120) : DEFAULTS.currentProgramme;
    const hostName = typeof body.hostName === 'string' ? body.hostName.trim().slice(0, 80) : DEFAULTS.hostName;
    const description = typeof body.description === 'string' ? body.description.trim().slice(0, 320) : DEFAULTS.description;

    if (streamUrl) {
      let parsed: URL;
      try {
        parsed = new URL(streamUrl);
      } catch {
        return NextResponse.json({ error: 'Enter a valid HTTPS stream URL.' }, { status: 400 });
      }
      if (parsed.protocol !== 'https:') {
        return NextResponse.json({ error: 'For security, the stream URL must use HTTPS.' }, { status: 400 });
      }
      if (streamUrl.length > 2000) {
        return NextResponse.json({ error: 'The stream URL is too long.' }, { status: 400 });
      }
    }

    const { error } = await supabase.from('broadcast_settings').upsert(
      {
        id: true,
        display_name: 'In His Presence',
        stream_url: streamUrl || null,
        is_live: isLive,
        current_programme: currentProgramme || DEFAULTS.currentProgramme,
        host_name: hostName || DEFAULTS.hostName,
        description: description || DEFAULTS.description,
        updated_at: new Date().toISOString(),
        updated_by: user.id,
      },
      { onConflict: 'id' }
    );
    if (error) {
      return NextResponse.json(
        { error: 'Could not save broadcast settings. Ensure supabase/schema.sql has been applied.' },
        { status: 500 }
      );
    }

    await supabase.from('activity_logs').insert({
      actor_id: user.id,
      action: 'broadcast.updated',
      target_type: 'broadcast_settings',
      target_id: 'true',
      details: { is_live: isLive, has_stream_url: Boolean(streamUrl), current_programme: currentProgramme },
    });

    return NextResponse.json({ ok: true, streamUrl, isLive, currentProgramme, hostName, description });
  } catch {
    return NextResponse.json({ error: 'Unable to save broadcast settings.' }, { status: 500 });
  }
}