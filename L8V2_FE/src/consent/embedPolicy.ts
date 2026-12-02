import type { RegistryItemId } from './registry';

export type EmbedProvider = Extract<RegistryItemId, 'spotify' | 'youtube' | 'soundcloud' | 'instagram'>;

/**
 * Hosts each provider's iframe may point at. The placeholder names a provider
 * before consent, so an embed must not be able to load something else once
 * consent is given.
 */
const ALLOWED_HOSTS: Record<EmbedProvider, readonly string[]> = {
  spotify: ['open.spotify.com'],
  youtube: ['www.youtube-nocookie.com', 'youtube-nocookie.com', 'www.youtube.com', 'youtube.com'],
  soundcloud: ['w.soundcloud.com'],
  instagram: ['www.instagram.com'],
};

/** Per-provider iframe `allow` lists, rather than trusting whatever the pasted code asked for. */
export const IFRAME_ALLOW: Record<EmbedProvider, string | undefined> = {
  spotify: 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture',
  youtube: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
  soundcloud: 'autoplay',
  instagram: 'clipboard-write; encrypted-media; picture-in-picture; web-share',
};

/**
 * Pull the iframe src out of admin-pasted embed HTML.
 *
 * DOMParser builds an inert document: nothing in it loads or executes. The
 * previous approach (innerHTML on a detached div) would already fetch an
 * <img> in the pasted code — a third-party request before any consent.
 */
export function extractIframeSrc(embedHtml: string | null | undefined): string | null {
  if (!embedHtml?.trim()) return null;
  const doc = new DOMParser().parseFromString(embedHtml, 'text/html');
  return doc.querySelector('iframe')?.getAttribute('src') ?? null;
}

/**
 * Validate an embed URL for its provider and normalise it. YouTube is
 * rewritten to youtube-nocookie.com (privacy-enhanced mode). Returns null for
 * anything not on the provider's allowlist or not HTTPS.
 */
/** Only Instagram's post/reel embed endpoint, never an arbitrary instagram.com page. */
const INSTAGRAM_EMBED_PATH = /^\/(p|reel)\/[A-Za-z0-9_-]{5,64}\/embed\/?$/;

/** Build the embed iframe src for a stored post. Returns null for a malformed shortcode. */
export function instagramEmbedSrc(kind: 'p' | 'reel', shortcode: string): string | null {
  return safeEmbedSrc('instagram', `https://www.instagram.com/${kind}/${encodeURIComponent(shortcode)}/embed/`);
}

export function safeEmbedSrc(provider: EmbedProvider, rawSrc: string | null): string | null {
  if (!rawSrc) return null;
  let url: URL;
  try {
    url = new URL(rawSrc);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || !ALLOWED_HOSTS[provider].includes(url.hostname)) return null;
  if (provider === 'instagram' && !INSTAGRAM_EMBED_PATH.test(url.pathname)) return null;
  if (provider === 'youtube') url.hostname = 'www.youtube-nocookie.com';
  return url.toString();
}
