/**
 * Instagram post URL handling.
 *
 * Admins paste a post or reel URL as copied from the app or the browser. We
 * store the canonical URL plus the shortcode, and the frontend builds the
 * embed iframe from the shortcode, so nothing pasted is ever rendered as HTML.
 */

export type InstagramPostKind = 'p' | 'reel';

export interface ParsedInstagramUrl {
  kind: InstagramPostKind;
  shortcode: string;
  /** https://www.instagram.com/{kind}/{shortcode}/ */
  canonicalUrl: string;
}

const HOSTS = new Set(['instagram.com', 'www.instagram.com']);
// Optional username segment: the app's share links are sometimes
// instagram.com/{user}/p/{shortcode}/.
const PATH = /^\/(?:[A-Za-z0-9._]+\/)?(p|reel|reels)\/([A-Za-z0-9_-]{5,64})\/?$/;

export function parseInstagramUrl(input: unknown): ParsedInstagramUrl | null {
  if (typeof input !== 'string') return null;
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || !HOSTS.has(url.hostname)) return null;

  const match = PATH.exec(url.pathname);
  if (!match) return null;

  const kind: InstagramPostKind = match[1] === 'p' ? 'p' : 'reel';
  const shortcode = match[2];
  return {
    kind,
    shortcode,
    canonicalUrl: `https://www.instagram.com/${kind}/${shortcode}/`,
  };
}
