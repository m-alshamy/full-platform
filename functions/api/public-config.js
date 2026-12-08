export async function onRequestGet({ env }) {
  const url = env.SUPABASE_URL;
  const anonKey = env.SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return Response.json(
      { error: 'Public Supabase configuration is missing' },
      { status: 500 }
    );
  }

  return Response.json(
    { supabaseUrl: url, supabaseAnonKey: anonKey },
    { headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' } }
  );
}
