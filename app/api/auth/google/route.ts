import { NextResponse, type NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabaseServer';

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${origin}/auth/callback`,
    },
  });

  if (error || !data.url) {
    if (error) {
      console.error('[auth/google] error:', error.message);
    }
    return NextResponse.redirect(`${origin}/onboarding?error=google`, 303);
  }

  return NextResponse.redirect(data.url, 303);
}
