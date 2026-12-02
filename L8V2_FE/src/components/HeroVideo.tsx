import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

/**
 * Full-bleed background video for the front-page hero.
 *
 * Files live in /public/videos: a muted 1080p H.264 MP4 (plays in every
 * browser) and a JPEG poster shown until it starts. Visitors who prefer
 * reduced motion get the poster only. If the video fails to load the component
 * hides itself, so the hero falls back to its gradient and orbs.
 */
const HERO_VIDEO = {
  mp4: '/videos/hero.mp4',
  poster: '/videos/hero-poster.jpg',
};

const HeroVideo: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  // Pause when reduced motion is turned on mid-visit; resume when it is turned off.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (reduceMotion) video.pause();
    else void video.play().catch(() => undefined);
  }, [reduceMotion]);

  if (failed) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true" data-testid="hero-video">
      <video
        ref={videoRef}
        className="h-full w-full object-cover"
        poster={HERO_VIDEO.poster}
        autoPlay={!reduceMotion}
        muted
        loop
        playsInline
        preload={reduceMotion ? 'none' : 'auto'}
        onError={() => setFailed(true)}
      >
        {/* A <source> error does not bubble to <video>, so it needs its own handler. */}
        <source src={HERO_VIDEO.mp4} type="video/mp4" onError={() => setFailed(true)} />
      </video>
      {/* Darken and fade into the page background at the bottom. */}
      <div className="absolute inset-0 bg-black/55" />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-b from-transparent to-[#050505]" />
    </div>
  );
};

export default HeroVideo;
