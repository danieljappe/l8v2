import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useHasConsent } from '../consent/useConsent';
import { IFRAME_ALLOW, instagramEmbedSrc } from '../consent/embedPolicy';
import ExternalContentPlaceholder from '../consent/ExternalContentPlaceholder';
import type { InstagramPost } from '../services/api';

interface Props {
  post: Pick<InstagramPost, 'id' | 'url' | 'shortcode' | 'kind'>;
  className?: string;
  /** Height before Instagram reports the real one, and of the consent placeholder. */
  initialHeight?: number;
  /** Skip the consent gate. Only for the admin preview, where the admin chose to load it. */
  bypassConsent?: boolean;
}

const INSTAGRAM_ORIGIN = 'https://www.instagram.com';

/**
 * One Instagram post, rendered by Instagram's own embed iframe.
 *
 * The iframe is built from the stored shortcode (never from pasted HTML) and
 * only after the visitor has allowed external media. Instagram's embed posts a
 * `MEASURE` message with its content height; we use it to size the frame so
 * the post is never cropped, which is what Instagram's embed.js would do.
 */
const InstagramEmbed: React.FC<Props> = ({ post, className = '', initialHeight = 620, bypassConsent = false }) => {
  const consented = useHasConsent('external_media');
  const allowed = bypassConsent || consented;
  const src = useMemo(() => instagramEmbedSrc(post.kind, post.shortcode), [post.kind, post.shortcode]);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(initialHeight);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!allowed || !src) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== INSTAGRAM_ORIGIN || event.source !== frameRef.current?.contentWindow) return;
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        const measured = Number(data?.details?.height);
        if (data?.type === 'MEASURE' && Number.isFinite(measured) && measured > 100 && measured < 3000) {
          setHeight(Math.ceil(measured));
        }
      } catch {
        // Not a message for us.
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [allowed, src]);

  if (!src) return null;

  if (!allowed) {
    return (
      <ExternalContentPlaceholder
        provider="instagram"
        height={Math.min(initialHeight, 420)}
        className={className}
        fallbackHref={post.url}
        fallbackLabel="Se opslaget på Instagram"
      />
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-white ${className}`} data-testid="instagram-embed">
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/5">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-400 border-t-transparent" />
        </div>
      )}
      <iframe
        ref={frameRef}
        src={src}
        title="Instagram-opslag fra L8"
        loading="lazy"
        allow={IFRAME_ALLOW.instagram}
        referrerPolicy="strict-origin-when-cross-origin"
        scrolling="no"
        onLoad={() => setLoaded(true)}
        className="block w-full"
        style={{ border: 0, height: `${height}px` }}
      />
    </div>
  );
};

export default InstagramEmbed;
