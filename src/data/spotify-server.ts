import { z } from 'zod';

const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
});

const trackSchema = z.object({
  is_playing: z.boolean(),
  progress_ms: z.number().nonnegative().nullable(),
  item: z.object({
    name: z.string(),
    duration_ms: z.number().positive(),
    artists: z.array(z.object({ name: z.string() })),
    album: z.object({
      name: z.string(),
      images: z.array(z.object({ url: z.url() })),
    }),
    external_urls: z.object({ spotify: z.url() }),
  }).nullable(),
}).passthrough();

type TokenCache = { accessToken: string; expiresAt: number };
let tokenCache: TokenCache | null = null;
let pendingTokenRequest: Promise<string> | null = null;

async function getAccessToken() {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 60_000) return tokenCache.accessToken;
  if (pendingTokenRequest) return pendingTokenRequest;

  pendingTokenRequest = (async () => {
    const clientId = process.env.SPOTIFY_CLIENT_ID;
    const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
    const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN;
    if (!clientId || !clientSecret || !refreshToken) throw new Error('Spotify is not configured');

    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('Spotify token request failed');

    const token = tokenResponseSchema.parse(await response.json());
    tokenCache = {
      accessToken: token.access_token,
      expiresAt: Date.now() + token.expires_in * 1000,
    };
    return token.access_token;
  })();

  try {
    return await pendingTokenRequest;
  } finally {
    pendingTokenRequest = null;
  }
}

export type SpotifyNowPlaying = {
  isPlaying: boolean;
  progressMs: number;
  title: string;
  artist: string;
  album: string;
  image: string | null;
  url: string;
  durationMs: number;
};

export async function getSpotifyNowPlaying(): Promise<SpotifyNowPlaying | null> {
  const accessToken = await getAccessToken();
  const response = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 204) return null;
  if (!response.ok) throw new Error('Spotify currently-playing request failed');

  const result = trackSchema.safeParse(await response.json());
  if (!result.success || !result.data.item) return null;
  const { item } = result.data;

  return {
    isPlaying: result.data.is_playing,
    progressMs: result.data.progress_ms ?? 0,
    title: item.name,
    artist: item.artists.map(({ name }) => name).join(', '),
    album: item.album.name,
    image: item.album.images[0]?.url ?? null,
    url: item.external_urls.spotify,
    durationMs: item.duration_ms,
  };
}
