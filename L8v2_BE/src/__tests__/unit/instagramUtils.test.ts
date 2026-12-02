import { parseInstagramUrl } from '@/utils/instagramUtils';

// ─── Valid inputs — EQ classes: post, reel, reels alias, username prefix ─────

describe('parseInstagramUrl — accepted URLs', () => {
  it('parses a post URL and canonicalises it', () => {
    expect(parseInstagramUrl('https://www.instagram.com/p/C9xYz12AbCd/')).toEqual({
      kind: 'p',
      shortcode: 'C9xYz12AbCd',
      canonicalUrl: 'https://www.instagram.com/p/C9xYz12AbCd/',
    });
  });

  it('parses a reel URL', () => {
    expect(parseInstagramUrl('https://www.instagram.com/reel/DAbc_-123/')?.kind).toBe('reel');
  });

  it('treats /reels/ as a reel and canonicalises to /reel/', () => {
    expect(parseInstagramUrl('https://www.instagram.com/reels/DAbc_-123/')?.canonicalUrl)
      .toBe('https://www.instagram.com/reel/DAbc_-123/');
  });

  it('accepts the bare instagram.com host and adds www', () => {
    expect(parseInstagramUrl('https://instagram.com/p/C9xYz12AbCd')?.canonicalUrl)
      .toBe('https://www.instagram.com/p/C9xYz12AbCd/');
  });

  it('drops share-link query strings (?igsh=…, ?utm_source=…)', () => {
    expect(parseInstagramUrl('https://www.instagram.com/p/C9xYz12AbCd/?igsh=abc123&utm_source=ig_web')?.canonicalUrl)
      .toBe('https://www.instagram.com/p/C9xYz12AbCd/');
  });

  it('accepts a username segment before /p/', () => {
    expect(parseInstagramUrl('https://www.instagram.com/aldrigl8/p/C9xYz12AbCd/')?.shortcode).toBe('C9xYz12AbCd');
  });

  it('trims surrounding whitespace from a pasted URL', () => {
    expect(parseInstagramUrl('  https://www.instagram.com/p/C9xYz12AbCd/ \n')?.shortcode).toBe('C9xYz12AbCd');
  });
});

// ─── Invalid inputs ──────────────────────────────────────────────────────────

describe('parseInstagramUrl — rejected input', () => {
  it.each([
    ['non-string', 42],
    ['null', null],
    ['empty string', ''],
    ['not a URL', 'instagram post'],
    ['http instead of https', 'http://www.instagram.com/p/C9xYz12AbCd/'],
    ['other host', 'https://www.facebook.com/p/C9xYz12AbCd/'],
    ['look-alike host', 'https://www.instagram.com.evil.example/p/C9xYz12AbCd/'],
    ['profile URL', 'https://www.instagram.com/aldrigl8/'],
    ['story URL', 'https://www.instagram.com/stories/aldrigl8/123/'],
    ['shortcode with illegal characters', 'https://www.instagram.com/p/abc$%^def/'],
    ['extra path segment', 'https://www.instagram.com/p/C9xYz12AbCd/embed/'],
  ])('rejects %s', (_label, input) => {
    expect(parseInstagramUrl(input)).toBeNull();
  });

  // BVA on shortcode length: 5..64 accepted.
  it('rejects a 4-character shortcode (just below the minimum)', () => {
    expect(parseInstagramUrl('https://www.instagram.com/p/abcd/')).toBeNull();
  });

  it('accepts a 5-character shortcode (the minimum)', () => {
    expect(parseInstagramUrl('https://www.instagram.com/p/abcde/')).not.toBeNull();
  });

  it('accepts a 64-character shortcode (the maximum)', () => {
    expect(parseInstagramUrl(`https://www.instagram.com/p/${'a'.repeat(64)}/`)).not.toBeNull();
  });

  it('rejects a 65-character shortcode (just above the maximum)', () => {
    expect(parseInstagramUrl(`https://www.instagram.com/p/${'a'.repeat(65)}/`)).toBeNull();
  });
});
