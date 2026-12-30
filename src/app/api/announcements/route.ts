import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('announcements')
      .select('id,title,body,category,is_pinned,published_at')
      .eq('is_published', true)
      .order('is_pinned', { ascending: false })
      .order('published_at', { ascending: false })
      .limit(20);
    if (error) return NextResponse.json({ announcements: [] });
    return NextResponse.json({ announcements: data || [] });
  } catch {
    return NextResponse.json({ announcements: [] });
  }
}
