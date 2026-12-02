import React from 'react';
import { motion } from 'framer-motion';
import { Instagram } from 'lucide-react';
import InstagramEmbed from '../components/InstagramEmbed';
import { useInstagramPosts } from '../hooks/useApi';
import { useSEO } from '../hooks/useSEO';
import { INSTAGRAM_PROFILE_URL } from '../config/social';

/**
 * Upcoming events, told through the Instagram posts that announce them.
 *
 * Admins choose and order the posts (placement "events"). When there is only
 * one event to announce they can add artist announcements alongside it, so the
 * page is never a lone post. Past events are deliberately not listed: they live
 * on Instagram and in the gallery.
 */
const Events: React.FC = () => {
  useSEO({
    title: 'Kommende Events - L8 Events',
    description:
      'Se L8 Events kommende begivenheder med fokus på den nye bølge af dansk musik. Følg med på Instagram for annonceringer og billetter.',
    keywords:
      'L8 Events, kommende events, dansk musik events, elektronisk musik, DJ events, musik events København, vækstlaget musik',
    url: '/events',
  });

  const { data: posts, loading, error } = useInstagramPosts('events');

  return (
    <div className="min-h-screen overflow-x-hidden px-4 pb-20 pt-28 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="mb-12 text-center text-5xl font-bold uppercase leading-none tracking-tight text-white sm:text-7xl lg:text-8xl"
        >
          Kommende events
        </motion.h1>

        {loading && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2" aria-busy="true" aria-label="Henter events">
            {[0, 1].map(i => (
              <div key={i} className="h-[520px] animate-pulse rounded-2xl bg-white/5" />
            ))}
          </div>
        )}

        {!loading && (error || !posts || posts.length === 0) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mx-auto flex max-w-xl flex-col items-center gap-6 rounded-2xl border border-white/10 bg-white/5 p-10 text-center"
            data-testid="events-empty"
          >
            <p className="text-xl text-white/80">Nye events annonceres snart – følg os på Instagram.</p>
            <a
              href={INSTAGRAM_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-l8-dark transition hover:bg-white/85"
            >
              <Instagram className="h-5 w-5" />
              @aldrigl8
            </a>
          </motion.div>
        )}

        {!loading && posts && posts.length > 0 && (
          <div
            className={`grid grid-cols-1 items-start gap-8 ${posts.length > 1 ? 'md:grid-cols-2' : 'mx-auto max-w-xl'}`}
            data-testid="events-posts"
          >
            {posts.map((post, i) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.5, delay: (i % 2) * 0.1 }}
              >
                <InstagramEmbed post={post} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Events;
