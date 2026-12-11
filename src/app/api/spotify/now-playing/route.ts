import { connection } from 'next/server';
import { getSpotifyNowPlaying } from '@/data/spotify-server';

export async function GET() {
  await connection();

  const configured = Boolean(
    process.env.SPOTIFY_CLIENT_ID &&
    process.env.SPOTIFY_CLIENT_SECRET &&
    process.env.SPOTIFY_REFRESH_TOKEN,
  );
  if (!configured) {
    return Response.json({ configured: false, track: null }, {
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  try {
    const track = await getSpotifyNowPlaying();
    return Response.json({ configured: true, track }, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return Response.json({ configured: true, track: null }, {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
